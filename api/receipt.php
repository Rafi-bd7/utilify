<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Dhaka');
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$user = require_auth($pdo);
$userId = (int)$user['id'];
$role = $user['role'];

$orderId = (int)($_GET['id'] ?? $_GET['order_id'] ?? 0);
$orderCode = trim((string)($_GET['code'] ?? ''));

if ($orderId > 0) {
    $stmt = $pdo->prepare('
        SELECT o.*,
               cu.email AS customer_email,
               dm.full_name AS delivery_man_name, dm.phone AS delivery_man_phone, dm.vehicle_type AS delivery_vehicle
        FROM orders o
        JOIN users cu ON cu.id = o.customer_id
        LEFT JOIN users dm ON dm.id = o.delivery_man_id
        WHERE o.id = ? LIMIT 1
    ');
    $stmt->execute([$orderId]);
} elseif ($orderCode !== '') {
    $stmt = $pdo->prepare('
        SELECT o.*,
               cu.email AS customer_email,
               dm.full_name AS delivery_man_name, dm.phone AS delivery_man_phone, dm.vehicle_type AS delivery_vehicle
        FROM orders o
        JOIN users cu ON cu.id = o.customer_id
        LEFT JOIN users dm ON dm.id = o.delivery_man_id
        WHERE o.order_code = ? LIMIT 1
    ');
    $stmt->execute([$orderCode]);
} else {
    json_response(['ok' => false, 'error' => 'Order ID is required.'], 400);
}

$order = $stmt->fetch();
if (!$order) {
    json_response(['ok' => false, 'error' => 'Order receipt not found.'], 404);
}

if ($role === 'customer' && (int)$order['customer_id'] !== $userId) {
    json_response(['ok' => false, 'error' => 'Unauthorized receipt access.'], 403);
}
if ($role === 'delivery' && (int)$order['delivery_man_id'] !== $userId) {
    json_response(['ok' => false, 'error' => 'This order is not assigned to you.'], 403);
}

$itemsStmt = $pdo->prepare('
    SELECT oi.*, p.sku, p.brand
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
    ORDER BY oi.id ASC
');
$itemsStmt->execute([(int)$order['id']]);
$items = $itemsStmt->fetchAll();

// Format order date & exact time
$createdDt = new DateTime((string)$order['created_at']);
$orderDateStr = $createdDt->format('d M Y');
$orderTimeStr = $createdDt->format('h:i:s A');
$generatedAt = (new DateTime())->format('d M Y, h:i A') . ' (BST)';

$showOtp = !($role === 'delivery' && $order['status'] !== 'delivered');
$otpValue = $showOtp ? (string)$order['delivery_otp'] : '****';

/**
 * Lightweight ISO-32000 PDF 1.4 Generator with Embedded JPEG & Type1 Fonts
 */
class UtilifyPdfReceipt {
    private float $w = 595.28; // A4 pt width
    private float $h = 841.89; // A4 pt height
    private array $pages = [];
    private string $cur = '';

    public function newPage(): void {
        if ($this->cur !== '') {
            $this->pages[] = $this->cur;
        }
        $this->cur = '';
    }

    private function y(float $topY): float {
        return $this->h - $topY;
    }

    private function rgb(array $c): string {
        return sprintf('%.3F %.3F %.3F', $c[0], $c[1], $c[2]);
    }

    public function rect(float $x, float $topY, float $w, float $h, ?array $fill = null, ?array $stroke = null, float $lw = 0.75): void {
        $by = $this->y($topY + $h);
        $this->cur .= "q\n";
        if ($stroke !== null) {
            $this->cur .= sprintf("%.2F w\n%s RG\n", $lw, $this->rgb($stroke));
        }
        if ($fill !== null) {
            $this->cur .= $this->rgb($fill) . " rg\n";
        }
        $op = ($fill !== null && $stroke !== null) ? 'B' : ($fill !== null ? 'f' : 'S');
        $this->cur .= sprintf("%.2F %.2F %.2F %.2F re %s\nQ\n", $x, $by, $w, $h, $op);
    }

    public function line(float $x1, float $y1, float $x2, float $y2, array $color = [0.88, 0.91, 0.94], float $lw = 0.75): void {
        $this->cur .= sprintf(
            "q %.2F w %s RG %.2F %.2F m %.2F %.2F l S Q\n",
            $lw,
            $this->rgb($color),
            $x1,
            $this->y($y1),
            $x2,
            $this->y($y2)
        );
    }

    public function image(string $name, float $x, float $topY, float $w, float $h): void {
        $by = $this->y($topY + $h);
        $this->cur .= sprintf("q %.2F 0 0 %.2F %.2F %.2F cm /%s Do Q\n", $w, $h, $x, $by, $name);
    }

    public function cleanText(string $str): string {
        $str = str_replace(["—", "–", "•", "’", "‘", "“", "”"], ["-", "-", "*", "'", "'", '"', '"'], $str);
        $converted = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $str);
        if ($converted !== false) {
            $str = $converted;
        }
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $str);
    }

    public function textWidth(string $str, float $size, bool $bold = false): float {
        $str = str_replace(["—", "–", "•"], ["-", "-", "*"], $str);
        $len = strlen($str);
        $w = 0.0;
        for ($i = 0; $i < $len; $i++) {
            $ch = $str[$i];
            if ($ch === 'i' || $ch === 'l' || $ch === '.' || $ch === ',' || $ch === ':' || $ch === ' ') {
                $w += 0.27;
            } elseif ($ch === 'm' || $ch === 'w' || $ch === 'M' || $ch === 'W') {
                $w += 0.80;
            } elseif (ctype_upper($ch)) {
                $w += ($bold ? 0.69 : 0.65);
            } elseif (ctype_digit($ch)) {
                $w += ($bold ? 0.56 : 0.54);
            } else {
                $w += ($bold ? 0.54 : 0.50);
            }
        }
        return $w * $size;
    }

    public function wrap(string $text, float $maxW, float $size, bool $bold = false): array {
        $words = preg_split('/\s+/', trim($text)) ?: [];
        $lines = [];
        $line = '';
        foreach ($words as $word) {
            $test = $line === '' ? $word : ($line . ' ' . $word);
            if ($this->textWidth($test, $size, $bold) <= $maxW) {
                $line = $test;
            } else {
                if ($line !== '') {
                    $lines[] = $line;
                }
                $line = $word;
            }
        }
        if ($line !== '') {
            $lines[] = $line;
        }
        return $lines ?: [''];
    }

    public function text(float $x, float $topY, string $str, string $font = 'F1', float $size = 10, array $color = [0.06, 0.09, 0.16]): void {
        $esc = $this->cleanText($str);
        $this->cur .= sprintf(
            "BT /%s %.2F Tf %s rg %.2F %.2F Td (%s) Tj ET\n",
            $font,
            $size,
            $this->rgb($color),
            $x,
            $this->y($topY),
            $esc
        );
    }

    public function textRight(float $rightX, float $topY, string $str, string $font = 'F1', float $size = 10, array $color = [0.06, 0.09, 0.16]): void {
        $bold = ($font === 'F2');
        $tw = $this->textWidth($str, $size, $bold);
        $this->text($rightX - $tw, $topY, $str, $font, $size, $color);
    }

    public function output(string $logoPath): string {
        if ($this->cur !== '') {
            $this->pages[] = $this->cur;
        }

        $objects = [];
        $addObj = function (string $body) use (&$objects): int {
            $id = count($objects) + 1;
            $objects[$id] = $body;
            return $id;
        };

        // 1: Catalog, 2: Pages placeholder
        $catalogId = $addObj('');
        $pagesId = $addObj('');

        // Fonts
        $f1 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        $f2 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        $f3 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

        // Logo JPEG XObject
        $imgId = null;
        if (file_exists($logoPath)) {
            $imgInfo = getimagesize($logoPath);
            $imgBytes = file_get_contents($logoPath);
            if ($imgInfo && $imgBytes !== false) {
                $iw = (int)$imgInfo[0];
                $ih = (int)$imgInfo[1];
                $imgId = $addObj(
                    "<< /Type /XObject /Subtype /Image /Width $iw /Height $ih /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($imgBytes) . " >>\nstream\n" . $imgBytes . "\nendstream"
                );
            }
        }

        $xobjStr = $imgId ? "/XObject << /Im1 $imgId 0 R >>" : '';
        $resStr = "<< /Font << /F1 $f1 0 R /F2 $f2 0 R /F3 $f3 0 R >> $xobjStr >>";

        $pageIds = [];
        foreach ($this->pages as $stream) {
            $compressed = gzcompress($stream);
            $len = strlen($compressed);
            $contentId = $addObj("<< /Filter /FlateDecode /Length $len >>\nstream\n$compressed\nendstream");
            $pageIds[] = $addObj("<< /Type /Page /Parent $pagesId 0 R /MediaBox [0 0 595.28 841.89] /Resources $resStr /Contents $contentId 0 R >>");
        }

        $kids = implode(' ', array_map(fn($id) => "$id 0 R", $pageIds));
        $objects[$pagesId] = "<< /Type /Pages /Kids [$kids] /Count " . count($pageIds) . " >>";
        $objects[$catalogId] = "<< /Type /Catalog /Pages $pagesId 0 R >>";

        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [0];
        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= "$id 0 obj\n$body\nendobj\n";
        }
        $xrefPos = strlen($pdf);
        $count = count($objects) + 1;
        $pdf .= "xref\n0 $count\n0000000000 65535 f \n";
        for ($i = 1; $i < $count; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }
        $pdf .= "trailer\n<< /Size $count /Root $catalogId 0 R >>\nstartxref\n$xrefPos\n%%EOF";
        return $pdf;
    }
}

// Color Palette (Matches Utilify Brand)
$C_NAVY = [0.051, 0.133, 0.208];   // #0d2235
$C_ORANGE = [0.784, 0.314, 0.071]; // #c85012
$C_TEAL = [0.051, 0.580, 0.533];   // #0d9488
$C_BLUE = [0.000, 0.431, 0.902];   // #006ee6
$C_TEXT = [0.059, 0.090, 0.165];   // #0f172a
$C_MUTED = [0.392, 0.455, 0.545];  // #64748b
$C_SOFT = [0.973, 0.980, 0.988];   // #f8fafc
$C_BORDER = [0.886, 0.910, 0.941]; // #e2e8f0
$C_WARM_BG = [1.000, 0.969, 0.929];// #fff7ed
$C_TEAL_BG = [0.941, 0.992, 0.980];// #f0fdfa
$C_WHITE = [1.0, 1.0, 1.0];

$pdf = new UtilifyPdfReceipt();
$pdf->newPage();

$drawPageHeader = function (bool $continued = false) use ($pdf, $order, $orderDateStr, $orderTimeStr, $C_NAVY, $C_ORANGE, $C_TEAL, $C_TEXT, $C_MUTED, $C_SOFT, $C_BORDER, $C_WHITE): float {
    // Top Brand Strip
    $pdf->rect(0, 0, 595.28, 10, $C_NAVY);
    $pdf->rect(0, 10, 595.28, 3.5, $C_ORANGE);

    // Logo Left
    $pdf->image('Im1', 36, 26, 66, 69);

    // Company Meta beside Logo
    $pdf->text(114, 43, 'Utilify Commerce Bangladesh', 'F2', 14.5, $C_NAVY);
    $pdf->text(114, 58, 'Official Online Hardware, Home Care & Utility Store', 'F1', 8.8, $C_ORANGE);
    $pdf->text(114, 72, 'Dhaka, Bangladesh', 'F1', 8.5, $C_MUTED);
    $pdf->text(114, 85, 'Call / WhatsApp: 01940538340  |  utilify.shop', 'F2', 8.2, $C_TEAL);

    // Right Official Receipt Box
    $pdf->rect(368, 26, 191, 72, $C_SOFT, $C_BORDER, 0.9);
    $pdf->rect(368, 26, 191, 20, $C_NAVY);
    $pdf->text(378, 39, $continued ? 'ORDER RECEIPT (CONT.)' : 'OFFICIAL ORDER RECEIPT', 'F2', 9.2, $C_WHITE);

    $pdf->text(378, 59, 'Receipt / Order ID:', 'F1', 8.2, $C_MUTED);
    $pdf->textRight(550, 59, (string)$order['order_code'], 'F2', 9.8, $C_ORANGE);

    $pdf->text(378, 73, 'Order Date:', 'F1', 8.2, $C_MUTED);
    $pdf->textRight(550, 73, $orderDateStr, 'F2', 8.5, $C_TEXT);

    $pdf->text(378, 87, 'Order Time:', 'F1', 8.2, $C_MUTED);
    $pdf->textRight(550, 87, $orderTimeStr . ' (BST)', 'F2', 8.5, $C_TEXT);

    $pdf->line(36, 108, 559, 108, $C_BORDER, 1.0);
    return 122.0;
};

$y = $drawPageHeader(false);

// Customer & Delivery / Payment Two-Column Cards
$fullAddr = (string)$order['delivery_address'];
$cityStr = trim((string)$order['delivery_city']);
if ($cityStr !== '' && stripos($fullAddr, $cityStr) === false) {
    $fullAddr .= ', ' . $cityStr;
}
$addrLines = $pdf->wrap($fullAddr, 226, 8.8, false);
$noteText = trim((string)($order['order_notes'] ?? ''));
$noteLines = $noteText !== '' ? $pdf->wrap('Note: ' . $noteText, 226, 8.2, false) : [];
$leftCardH = max(106, 68 + count($addrLines) * 12 + count($noteLines) * 11);
$rightCardH = $leftCardH;

// Left Card: Customer Details
$pdf->rect(36, $y, 254, $leftCardH, $C_WHITE, $C_BORDER, 0.9);
$pdf->rect(36, $y, 254, 21, $C_SOFT, $C_BORDER, 0.8);
$pdf->text(46, $y + 14, 'CUSTOMER & DELIVERY DETAILS', 'F2', 8.5, $C_NAVY);

$cy = $y + 35;
$pdf->text(46, $cy, (string)$order['customer_name'], 'F2', 11.0, $C_TEXT);
$cy += 14;
$pdf->text(46, $cy, 'Phone: ' . (string)$order['customer_phone'], 'F1', 8.8, $C_TEXT);
$cy += 13;
$pdf->text(46, $cy, 'Email: ' . (string)$order['customer_email'], 'F1', 8.5, $C_MUTED);
$cy += 14;
foreach ($addrLines as $al) {
    $pdf->text(46, $cy, $al, 'F1', 8.7, $C_TEXT);
    $cy += 12;
}
foreach ($noteLines as $nl) {
    $pdf->text(46, $cy, $nl, 'F3', 8.1, $C_ORANGE);
    $cy += 11;
}

// Right Card: Payment, Status, Rider & OTP
$pdf->rect(305, $y, 254, $rightCardH, $C_WHITE, $C_BORDER, 0.9);
$pdf->rect(305, $y, 254, 21, $C_SOFT, $C_BORDER, 0.8);
$pdf->text(315, $y + 14, 'PAYMENT, STATUS & DISPATCH INFO', 'F2', 8.5, $C_NAVY);

$ry = $y + 35;
$statusLabel = strtoupper(str_replace('_', ' ', (string)$order['status']));
$payStatusLabel = strtoupper(str_replace('_', ' ', (string)$order['payment_status']));

$pdf->text(315, $ry, 'Order Status:', 'F1', 8.6, $C_MUTED);
$pdf->textRight(548, $ry, $statusLabel, 'F2', 8.8, $order['status'] === 'delivered' ? $C_TEAL : $C_ORANGE);
$ry += 14;

$pdf->text(315, $ry, 'Payment Method:', 'F1', 8.6, $C_MUTED);
$pdf->textRight(548, $ry, (string)$order['payment_method'] . ' (' . $payStatusLabel . ')', 'F2', 8.6, $C_TEXT);
$ry += 14;

$riderInfo = $order['delivery_man_name']
    ? $order['delivery_man_name'] . ' (' . $order['delivery_man_phone'] . ')'
    : 'Pending Admin Rider Assignment';
$pdf->text(315, $ry, 'Assigned Rider:', 'F1', 8.6, $C_MUTED);
$pdf->textRight(548, $ry, $riderInfo, 'F2', 8.3, $C_TEXT);
$ry += 16;

// Highlighted Delivery OTP Strip inside Right Card
$pdf->rect(315, $ry - 4, 234, 26, $C_WARM_BG, $C_ORANGE, 0.9);
$pdf->text(324, $ry + 12, 'DELIVERY VERIFICATION OTP:', 'F2', 8.2, $C_ORANGE);
$pdf->textRight(540, $ry + 13, $otpValue, 'F2', 13.0, $C_NAVY);

$y += $leftCardH + 18;

// Itemized Order Table Header
$drawTableHeader = function (float $topY) use ($pdf, $C_NAVY, $C_WHITE): float {
    $pdf->rect(36, $topY, 523, 24, $C_NAVY);
    $pdf->text(44, $topY + 15.5, '#', 'F2', 8.5, $C_WHITE);
    $pdf->text(68, $topY + 15.5, 'PRODUCT NAME & VARIANT', 'F2', 8.5, $C_WHITE);
    $pdf->text(308, $topY + 15.5, 'SKU', 'F2', 8.5, $C_WHITE);
    $pdf->textRight(408, $topY + 15.5, 'QTY', 'F2', 8.5, $C_WHITE);
    $pdf->textRight(482, $topY + 15.5, 'UNIT PRICE', 'F2', 8.5, $C_WHITE);
    $pdf->textRight(551, $topY + 15.5, 'TOTAL (BDT)', 'F2', 8.5, $C_WHITE);
    return $topY + 24;
};

$y = $drawTableHeader($y);

$idx = 1;
foreach ($items as $item) {
    $title = (string)$item['product_name'];
    if (!empty($item['variant'])) {
        $title .= ' [' . $item['variant'] . ']';
    }
    $titleLines = $pdf->wrap($title, 228, 9.0, true);
    $rowH = max(24, 12 + count($titleLines) * 11.5);

    // Page break if needed
    if ($y + $rowH > 720) {
        $pdf->text(36, 822, 'Utilify — Official Order Receipt ' . (string)$order['order_code'] . ' | Continued on next page...', 'F3', 8.0, $C_MUTED);
        $pdf->newPage();
        $y = $drawPageHeader(true);
        $y = $drawTableHeader($y);
    }

    $bg = ($idx % 2 === 0) ? $C_SOFT : $C_WHITE;
    $pdf->rect(36, $y, 523, $rowH, $bg, $C_BORDER, 0.5);

    $ty = $y + 15;
    $pdf->text(44, $ty, str_pad((string)$idx, 2, '0', STR_PAD_LEFT), 'F1', 8.8, $C_MUTED);

    $ly = $ty;
    foreach ($titleLines as $tl) {
        $pdf->text(68, $ly, $tl, 'F2', 8.8, $C_TEXT);
        $ly += 11;
    }

    $sku = (string)($item['sku'] ?: ('UM-' . $item['product_id']));
    $pdf->text(308, $ty, $sku, 'F1', 8.2, $C_MUTED);
    $pdf->textRight(408, $ty, (string)$item['quantity'], 'F2', 9.0, $C_TEXT);
    $pdf->textRight(482, $ty, number_format((float)$item['unit_price'], 0), 'F1', 8.8, $C_TEXT);
    $pdf->textRight(551, $ty, number_format((float)$item['line_total'], 0), 'F2', 9.0, $C_TEXT);

    $y += $rowH;
    $idx++;
}

$y += 16;
if ($y + 130 > 790) {
    $pdf->newPage();
    $y = $drawPageHeader(true);
}

// Left Bottom: Authenticity & Support Box
$refCode = 'UTL-' . strtoupper(substr(md5($order['order_code'] . $order['created_at']), 0, 8));
$pdf->rect(36, $y, 286, 108, $C_TEAL_BG, $C_TEAL, 0.9);
$pdf->text(48, $y + 18, 'VERIFIED DIGITAL ORDER RECEIPT', 'F2', 9.2, $C_TEAL);
$pdf->text(48, $y + 34, 'Verification Ref: ' . $refCode, 'F2', 8.5, $C_NAVY);
$pdf->text(48, $y + 49, 'Total Items Ordered: ' . count($items) . ' line(s)', 'F1', 8.5, $C_TEXT);
$pdf->text(48, $y + 64, 'Need help with this order or delivery?', 'F1', 8.4, $C_MUTED);
$pdf->text(48, $y + 78, 'Call or WhatsApp: 01940538340', 'F2', 9.5, $C_ORANGE);
$pdf->text(48, $y + 94, 'Keep your 4-digit OTP ready when the rider arrives.', 'F3', 8.0, $C_MUTED);

// Right Bottom: Totals Box
$pdf->rect(338, $y, 221, 108, $C_WHITE, $C_BORDER, 0.9);
$sumY = $y + 20;

$pdf->text(350, $sumY, 'Subtotal:', 'F1', 9.2, $C_MUTED);
$pdf->textRight(547, $sumY, 'BDT ' . number_format((float)$order['subtotal'], 2), 'F2', 9.2, $C_TEXT);
$sumY += 18;

$disc = (float)$order['discount_amount'];
$discLbl = $order['coupon_code'] ? ('Discount (' . $order['coupon_code'] . '):') : 'Discount:';
$pdf->text(350, $sumY, $discLbl, 'F1', 9.2, $C_TEAL);
$pdf->textRight(547, $sumY, '- BDT ' . number_format($disc, 2), 'F2', 9.2, $C_TEAL);
$sumY += 18;

$delivFee = (float)$order['delivery_fee'];
$pdf->text(350, $sumY, 'Delivery Fee (' . $order['delivery_city'] . '):', 'F1', 9.2, $C_MUTED);
$pdf->textRight(547, $sumY, $delivFee <= 0 ? 'FREE' : ('BDT ' . number_format($delivFee, 2)), 'F2', 9.2, $C_TEXT);

// Grand Total Highlight Bar
$pdf->rect(338, $y + 70, 221, 38, $C_NAVY);
$pdf->text(350, $y + 92, 'GRAND TOTAL', 'F2', 10.5, $C_WHITE);
$pdf->textRight(547, $y + 93, 'BDT ' . number_format((float)$order['total_amount'], 2), 'F2', 13.0, [0.96, 0.706, 0.0]);

// Footer Strip
$pdf->line(36, 792, 559, 792, $C_BORDER, 0.8);
$pdf->text(36, 807, 'Thank you for shopping with Utilify Commerce Bangladesh!', 'F2', 8.5, $C_NAVY);
$pdf->textRight(559, 807, 'Generated: ' . $generatedAt, 'F1', 8.0, $C_MUTED);
$pdf->text(36, 820, 'This is a computer-generated official receipt from Utilify XAMPP Order Management System.', 'F3', 7.8, $C_MUTED);

$pdfBytes = $pdf->output(dirname(__DIR__) . '/assets/img/utilify-logo-pdf.jpg');
$filename = 'Utilify-Receipt-' . preg_replace('/[^A-Za-z0-9\-]/', '', (string)$order['order_code']) . '.pdf';
$disposition = ($_GET['download'] ?? '1') === '0' ? 'inline' : 'attachment';

header_remove('Content-Type');
header('Content-Type: application/pdf');
header("Content-Disposition: $disposition; filename=\"$filename\"");
header('Content-Length: ' . strlen($pdfBytes));
header('Cache-Control: private, max-age=0, must-revalidate');
echo $pdfBytes;
exit;
