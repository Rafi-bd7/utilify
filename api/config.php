<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_samesite', 'Lax');
    session_start();
}

define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'utilitymart_db');
define('DB_USER', 'root');
define('DB_PASS', '');

define('SUPPORT_PHONE_DISPLAY', '01940538340');
define('SUPPORT_PHONE_RAW', '+8801940538340');
define('WHATSAPP_NUMBER', '8801940538340');

header('Content-Type: application/json; charset=utf-8');

function get_pdo(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        json_response([
            'ok' => false,
            'error' => 'Database connection failed. Ensure XAMPP MySQL is running and utilitymart_db exists.',
            'details' => $e->getMessage(),
        ], 500);
    }
    return $pdo;
}

function json_response(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return $_POST ?: [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function current_user(PDO $pdo): ?array {
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id, full_name, email, phone, role, city, address, profile_image, vehicle_type, nid_or_dl_number, rider_badge_id, license_status, license_issued_at, license_expires_at, availability_status, avatar_color, is_active, last_login_at, login_count, created_at FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user || !(int)$user['is_active']) {
        unset($_SESSION['user_id'], $_SESSION['user_role']);
        return null;
    }
    return $user;
}

function record_user_activity(PDO $pdo, int $userId, string $fullName, string $email, string $phone, string $role, string $actionType = 'login'): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
    try {
        $pdo->prepare('UPDATE users SET last_login_at = NOW(), login_count = login_count + 1 WHERE id = ?')->execute([$userId]);
        $pdo->prepare('INSERT INTO login_logs (user_id, full_name, email, phone, role, action_type, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$userId, $fullName, $email, $phone, $role, $actionType, $ip]);
    } catch (Throwable $e) {
        // Keep login resilient if log table hasn't been migrated yet
    }
}

function save_uploaded_avatar(string $fieldName = 'avatar'): ?string {
    if (empty($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $file = $_FILES[$fieldName];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Profile photo upload failed.');
    }
    if ((int)$file['size'] > 5 * 1024 * 1024) {
        throw new RuntimeException('Profile photo must be under 5 MB.');
    }
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($extMap[$mime])) {
        throw new RuntimeException('Only JPG, PNG, or WEBP profile images are allowed.');
    }
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'img' . DIRECTORY_SEPARATOR . 'avatars';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $filename = 'avatar_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
    $dest = $dir . DIRECTORY_SEPARATOR . $filename;
    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        throw new RuntimeException('Could not save profile image.');
    }
    return 'assets/img/avatars/' . $filename;
}

function generate_rider_badge_id(int $userId): string {
    return 'UTL-RDR-' . date('Y') . '-' . str_pad((string)$userId, 4, '0', STR_PAD_LEFT);
}

/**
 * Normalizes product variants_json into structured [{label, price, original_price}] objects.
 */
function normalize_product_variants(array $product): array {
    $raw = !empty($product['variants_json']) ? json_decode((string)$product['variants_json'], true) : [];
    if (!is_array($raw)) {
        return [];
    }
    $basePrice = (float)($product['price'] ?? 0);
    $baseOrig = !empty($product['original_price']) ? (float)$product['original_price'] : null;
    $out = [];
    foreach ($raw as $item) {
        if (is_array($item) && !empty($item['label'])) {
            $p = isset($item['price']) && (float)$item['price'] > 0 ? (float)$item['price'] : $basePrice;
            $op = isset($item['original_price']) && (float)$item['original_price'] > 0 ? (float)$item['original_price'] : null;
            $out[] = [
                'label' => trim((string)$item['label']),
                'price' => $p,
                'original_price' => $op,
            ];
        } elseif (is_string($item) && trim($item) !== '') {
            $out[] = [
                'label' => trim($item),
                'price' => $basePrice,
                'original_price' => $baseOrig,
            ];
        }
    }
    return $out;
}

/**
 * Resolves exact unit price and original_price for a given product + variant label.
 */
function resolve_product_variant_price(array $product, string $variantLabel = ''): array {
    $variants = normalize_product_variants($product);
    $basePrice = (float)$product['price'];
    $baseOrig = !empty($product['original_price']) ? (float)$product['original_price'] : null;
    $trimmed = trim($variantLabel);

    if (!empty($variants)) {
        foreach ($variants as $v) {
            if ($trimmed !== '' && strcasecmp($v['label'], $trimmed) === 0) {
                return [
                    'variant' => $v['label'],
                    'price' => (float)$v['price'],
                    'original_price' => $v['original_price'],
                ];
            }
        }
        if ($trimmed === '') {
            return [
                'variant' => $variants[0]['label'],
                'price' => (float)$variants[0]['price'],
                'original_price' => $variants[0]['original_price'],
            ];
        }
    }

    return [
        'variant' => $trimmed,
        'price' => $basePrice,
        'original_price' => $baseOrig,
    ];
}

function require_auth(PDO $pdo, array $allowedRoles = []): array {
    $user = current_user($pdo);
    if (!$user) {
        json_response(['ok' => false, 'error' => 'Please log in to continue.'], 401);
    }
    if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles, true)) {
        json_response(['ok' => false, 'error' => 'Access denied for your role.'], 403);
    }
    return $user;
}

function create_notification(PDO $pdo, int $userId, ?int $orderId, string $title, string $body, string $type = 'order'): void {
    $stmt = $pdo->prepare('INSERT INTO notifications (user_id, order_id, title, body, type) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$userId, $orderId, $title, $body, $type]);
}

function notify_admins(PDO $pdo, ?int $orderId, string $title, string $body, string $type = 'order'): void {
    $admins = $pdo->query("SELECT id FROM users WHERE role = 'admin' AND is_active = 1")->fetchAll();
    foreach ($admins as $adm) {
        create_notification($pdo, (int)$adm['id'], $orderId, $title, $body, $type);
    }
}

function add_timeline(PDO $pdo, int $orderId, string $status, string $actorName, string $actorRole, string $note): void {
    $stmt = $pdo->prepare('INSERT INTO order_timeline (order_id, status, actor_name, actor_role, note) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$orderId, $status, $actorName, $actorRole, $note]);
}

function calc_delivery_fee(string $city, float $subtotal): float {
    $isDhaka = stripos(trim($city), 'dhaka') !== false;
    if ($isDhaka) {
        return $subtotal >= 3000 ? 0.0 : 60.0;
    }
    return $subtotal >= 5000 ? 0.0 : 120.0;
}

function slugify(string $text): string {
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    return trim((string)$text, '-') ?: ('item-' . time());
}
