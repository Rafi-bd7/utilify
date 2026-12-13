<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Dhaka');
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$user = current_user($pdo);

$riderId = (int)($_GET['id'] ?? 0);
$badge = trim((string)($_GET['badge'] ?? ''));

if ($riderId > 0) {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ? AND role = 'delivery' LIMIT 1");
    $stmt->execute([$riderId]);
} elseif ($badge !== '') {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE rider_badge_id = ? AND role = 'delivery' LIMIT 1");
    $stmt->execute([strtoupper($badge)]);
} elseif ($user && $user['role'] === 'delivery') {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ? AND role = 'delivery' LIMIT 1");
    $stmt->execute([(int)$user['id']]);
} else {
    json_response(['ok' => false, 'error' => 'Rider ID or License Badge ID is required.'], 400);
}

$rider = $stmt->fetch();
if (!$rider) {
    json_response(['ok' => false, 'error' => 'Delivery rider license not found.'], 404);
}

class UtilifyLicensePdf {
    private float $w = 595.28;
    private float $h = 841.89;
    private string $cur = '';

    private function y(float $topY): float {
        return $this->h - $topY;
    }

    private function rgb(array $c): string {
        return sprintf('%.3F %.3F %.3F', $c[0], $c[1], $c[2]);
    }

    public function rect(float $x, float $topY, float $w, float $h, ?array $fill = null, ?array $stroke = null, float $lw = 0.8): void {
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

    public function line(float $x1, float $y1, float $x2, float $y2, array $color, float $lw = 0.8): void {
        $this->cur .= sprintf("q %.2F w %s RG %.2F %.2F m %.2F %.2F l S Q\n", $lw, $this->rgb($color), $x1, $this->y($y1), $x2, $this->y($y2));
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

    public function text(float $x, float $topY, string $str, string $font = 'F1', float $size = 10, array $color = [0.06, 0.09, 0.16]): void {
        $esc = $this->cleanText($str);
        $this->cur .= sprintf("BT /%s %.2F Tf %s rg %.2F %.2F Td (%s) Tj ET\n", $font, $size, $this->rgb($color), $x, $this->y($topY), $esc);
    }

    public function output(string $logoPath, string $avatarPath): string {
        $objects = [];
        $addObj = function (string $body) use (&$objects): int {
            $id = count($objects) + 1;
            $objects[$id] = $body;
            return $id;
        };

        $catalogId = $addObj('');
        $pagesId = $addObj('');
        $f1 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        $f2 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        $f3 = $addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

        $xobjs = [];
        $loadJpeg = function (string $path, string $name) use (&$xobjs, $addObj): void {
            if (!file_exists($path)) {
                return;
            }
            $bytes = file_get_contents($path);
            if ($bytes === false || substr($bytes, 0, 2) !== "\xFF\xD8") {
                return;
            }
            $info = @getimagesize($path);
            if (!$info) {
                return;
            }
            $id = $addObj("<< /Type /XObject /Subtype /Image /Width {$info[0]} /Height {$info[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " . strlen($bytes) . " >>\nstream\n" . $bytes . "\nendstream");
            $xobjs[] = "/$name $id 0 R";
        };

        $loadJpeg($logoPath, 'ImLogo');
        $loadJpeg($avatarPath, 'ImPhoto');

        $xobjStr = $xobjs ? ('/XObject << ' . implode(' ', $xobjs) . ' >>') : '';
        $resStr = "<< /Font << /F1 $f1 0 R /F2 $f2 0 R /F3 $f3 0 R >> $xobjStr >>";

        $compressed = gzcompress($this->cur);
        $contentId = $addObj("<< /Filter /FlateDecode /Length " . strlen($compressed) . " >>\nstream\n$compressed\nendstream");
        $pageId = $addObj("<< /Type /Page /Parent $pagesId 0 R /MediaBox [0 0 595.28 841.89] /Resources $resStr /Contents $contentId 0 R >>");

        $objects[$pagesId] = "<< /Type /Pages /Kids [$pageId 0 R] /Count 1 >>";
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

$NAVY = [0.051, 0.133, 0.208];
$ORANGE = [0.784, 0.314, 0.071];
$TEAL = [0.051, 0.580, 0.533];
$GREEN = [0.086, 0.639, 0.290];
$AMBER = [0.851, 0.467, 0.024];
$RED = [0.863, 0.149, 0.149];
$TEXT = [0.059, 0.090, 0.165];
$MUTED = [0.392, 0.455, 0.545];
$SOFT = [0.973, 0.980, 0.988];
$BORDER = [0.82, 0.86, 0.91];
$WHITE = [1.0, 1.0, 1.0];

$isVerified = ($rider['license_status'] === 'verified' && (int)$rider['is_active'] === 1);
$statusColor = $isVerified ? $GREEN : ($rider['license_status'] === 'pending' ? $AMBER : $RED);
$statusText = $isVerified ? 'VERIFIED COMPANY RIDER' : ($rider['license_status'] === 'pending' ? 'PENDING VERIFICATION' : 'SUSPENDED / INACTIVE');

$badgeCode = (string)($rider['rider_badge_id'] ?: ('UTL-RDR-' . $rider['id']));
$issuedStr = $rider['license_issued_at'] ? date('d M Y', strtotime((string)$rider['license_issued_at'])) : date('d M Y');
$expiresStr = $rider['license_expires_at'] ? date('d M Y', strtotime((string)$rider['license_expires_at'])) : '31 Dec 2028';

$pdf = new UtilifyLicensePdf();

// Outer A4 Document Header
$pdf->rect(0, 0, 595.28, 12, $NAVY);
$pdf->rect(0, 12, 595.28, 4, $ORANGE);
$pdf->text(48, 48, 'UTILIFY OFFICIAL FLEET CREDENTIAL & DELIVERY LICENSE', 'F2', 14.5, $NAVY);
$pdf->text(48, 65, 'Present this card or verify Badge ID online to confirm the bearer is an authorized Utilify delivery rider.', 'F1', 9.2, $MUTED);

// ---------- FRONT OF OFFICIAL LICENSE CARD (498 x 308 pt) ----------
$cx = 48;
$cy = 90;
$cw = 498;
$ch = 308;

$pdf->rect($cx, $cy, $cw, $ch, $WHITE, $NAVY, 1.5);
// Card Top Header Bar
$pdf->rect($cx, $cy, $cw, 74, $NAVY);
$pdf->rect($cx, $cy + 74, $cw, 4, $ORANGE);

// White rounded-feel logo box inside navy card header
$pdf->rect($cx + 16, $cy + 10, 52, 54, $WHITE);
$pdf->image('ImLogo', $cx + 19, $cy + 13, 46, 48);

$pdf->text($cx + 80, $cy + 31, 'Utilify Commerce Bangladesh', 'F2', 15, $WHITE);
$pdf->text($cx + 80, $cy + 47, 'OFFICIAL COMPANY DELIVERY LICENSE', 'F2', 9.5, [0.96, 0.706, 0.0]);
$pdf->text($cx + 80, $cy + 61, 'Utilify Fleet Operations  |  Helpline: 01940538340', 'F1', 8.2, [0.82, 0.87, 0.92]);

// Status Badge Top-Right on Card Header
$pdf->rect($cx + 332, $cy + 22, 152, 24, $statusColor);
$pdf->text($cx + 340, $cy + 37, $statusText, 'F2', 8.4, $WHITE);

// Rider Photo Frame (Left)
$px = $cx + 20;
$py = $cy + 94;
$pdf->rect($px - 3, $py - 3, 132, 152, $SOFT, $TEAL, 1.4);
$pdf->image('ImPhoto', $px, $py, 126, 146);

// Badge ID Pill under Photo
$pdf->rect($px - 3, $py + 154, 132, 24, $NAVY);
$pdf->text($px + 9, $py + 169, $badgeCode, 'F2', 9.8, [0.96, 0.706, 0.0]);

// Rider Details (Right of Photo)
$dx = $cx + 172;
$dy = $cy + 108;

$pdf->text($dx, $dy, 'BEARER FULL NAME', 'F2', 7.5, $MUTED);
$pdf->text($dx, $dy + 15, (string)$rider['full_name'], 'F2', 15, $NAVY);

$dy += 36;
$pdf->text($dx, $dy, 'PHONE NUMBER', 'F2', 7.5, $MUTED);
$pdf->text($dx + 165, $dy, 'CITY / HUB', 'F2', 7.5, $MUTED);
$pdf->text($dx, $dy + 13, (string)$rider['phone'], 'F2', 10.2, $TEXT);
$pdf->text($dx + 165, $dy + 13, (string)($rider['city'] ?: 'Dhaka'), 'F2', 10.2, $TEXT);

$dy += 34;
$pdf->text($dx, $dy, 'ASSIGNED VEHICLE', 'F2', 7.5, $MUTED);
$pdf->text($dx + 165, $dy, 'NID / DRIVING LICENSE NO.', 'F2', 7.5, $MUTED);
$pdf->text($dx, $dy + 13, (string)($rider['vehicle_type'] ?: 'Company Motorbike'), 'F2', 9.5, $TEXT);
$pdf->text($dx + 165, $dy + 13, (string)($rider['nid_or_dl_number'] ?: 'VERIFIED ON FILE'), 'F2', 9.5, $TEXT);

$dy += 34;
$pdf->text($dx, $dy, 'ISSUED DATE', 'F2', 7.5, $MUTED);
$pdf->text($dx + 105, $dy, 'VALID UNTIL', 'F2', 7.5, $MUTED);
$pdf->text($dx + 205, $dy, 'BASE HUB', 'F2', 7.5, $MUTED);
$pdf->text($dx, $dy + 13, $issuedStr, 'F2', 9.5, $TEAL);
$pdf->text($dx + 105, $dy + 13, $expiresStr, 'F2', 9.5, $ORANGE);
$pdf->text($dx + 205, $dy + 13, substr((string)($rider['address'] ?: 'Dhaka Hub'), 0, 22), 'F1', 8.8, $TEXT);

// Bottom Security Strip inside Front Card
$pdf->rect($cx, $cy + $ch - 26, $cw, 26, $SOFT, $BORDER, 0.6);
$pdf->text($cx + 16, $cy + $ch - 9, 'AUTH HASH: UTL-AUTH-' . strtoupper(substr(md5($badgeCode . $rider['phone']), 0, 10)), 'F2', 8.0, $NAVY);
$pdf->text($cx + 255, $cy + $ch - 9, 'Verify Rider via Utilify Portal or 01940538340', 'F2', 8.0, $TEAL);

// ---------- BACK / VERIFICATION CERTIFICATE CARD (498 x 220 pt) ----------
$by = 432;
$bh = 215;
$pdf->rect($cx, $by, $cw, $bh, $WHITE, $BORDER, 1.2);
$pdf->rect($cx, $by, $cw, 28, $SOFT, $BORDER, 0.8);
$pdf->text($cx + 16, $by + 18, 'CUSTOMER VERIFICATION & COMPANY SECURITY GUIDELINES', 'F2', 9.2, $NAVY);

$pdf->text($cx + 18, $by + 48, '1. How Customers Verify This Delivery Rider:', 'F2', 9.5, $TEAL);
$pdf->text($cx + 28, $by + 63, '- Confirm the rider photo above matches the person delivering your parcel.', 'F1', 8.8, $TEXT);
$pdf->text($cx + 28, $by + 77, '- Check Badge ID (' . $badgeCode . ') or Phone (' . $rider['phone'] . ') on Utilify Verify Rider page.', 'F1', 8.8, $TEXT);
$pdf->text($cx + 28, $by + 91, '- Never share your 4-digit Order Delivery OTP before inspecting your sealed package.', 'F1', 8.8, $TEXT);

$pdf->text($cx + 18, $by + 116, '2. Company Property & Conduct Notice:', 'F2', 9.5, $ORANGE);
$pdf->text($cx + 28, $by + 131, '- This license remains the property of Utilify Commerce Bangladesh, Dhaka.', 'F1', 8.8, $TEXT);
$pdf->text($cx + 28, $by + 145, '- Only riders marked VERIFIED COMPANY RIDER are authorized to collect COD payments.', 'F1', 8.8, $TEXT);

// Authorized Signature Block
$pdf->line($cx + 315, $by + 178, $cx + 475, $by + 178, $NAVY, 0.9);
$pdf->text($cx + 322, $by + 191, 'Authorized Fleet Operations', 'F2', 8.5, $NAVY);
$pdf->text($cx + 322, $by + 203, 'Utilify Commerce Bangladesh', 'F1', 7.5, $MUTED);

$pdf->text(48, 795, 'Generated on ' . date('d M Y, h:i A') . ' (BST)  |  24/7 Support & WhatsApp: 01940538340', 'F1', 8.5, $MUTED);

$rootDir = dirname(__DIR__);
$logoPath = $rootDir . '/assets/img/utilify-logo-pdf.jpg';
$avatarRel = (string)($rider['profile_image'] ?: 'assets/img/avatars/rider-1.jpg');
$avatarPath = $rootDir . '/' . ltrim($avatarRel, '/');
if (!file_exists($avatarPath) || substr((string)file_get_contents($avatarPath), 0, 2) !== "\xFF\xD8") {
    $avatarPath = $rootDir . '/assets/img/avatars/rider-1.jpg';
}

$pdfBytes = $pdf->output($logoPath, $avatarPath);
$filename = 'Utilify-Rider-License-' . preg_replace('/[^A-Za-z0-9\-]/', '', $badgeCode) . '.pdf';
$disposition = ($_GET['download'] ?? '1') === '0' ? 'inline' : 'attachment';

header_remove('Content-Type');
header('Content-Type: application/pdf');
header("Content-Disposition: $disposition; filename=\"$filename\"");
header('Content-Length: ' . strlen($pdfBytes));
echo $pdfBytes;
exit;
