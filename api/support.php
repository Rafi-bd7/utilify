<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

// Public: Verify whether a Delivery Man belongs to Utilify Company (by Badge ID or Phone)
if ($action === 'verify_rider') {
    $q = trim((string)($_GET['q'] ?? $_GET['badge'] ?? $input['q'] ?? ''));
    if ($q === '') {
        $rows = $pdo->query("
            SELECT u.id, u.full_name, u.phone, u.city, u.profile_image, u.vehicle_type,
                   u.rider_badge_id, u.license_status, u.license_issued_at, u.license_expires_at,
                   u.availability_status, u.is_active,
                   (SELECT COUNT(*) FROM orders o WHERE o.delivery_man_id = u.id AND o.status = 'delivered') AS completed_deliveries
            FROM users u
            WHERE u.role = 'delivery' AND u.is_active = 1 AND u.license_status = 'verified'
            ORDER BY u.id ASC
        ")->fetchAll();
        json_response(['ok' => true, 'riders' => $rows]);
    }
    $cleanPhone = preg_replace('/[^0-9]/', '', $q);
    $stmt = $pdo->prepare("
        SELECT u.id, u.full_name, u.phone, u.city, u.profile_image, u.vehicle_type,
               u.nid_or_dl_number, u.rider_badge_id, u.license_status, u.license_issued_at, u.license_expires_at,
               u.availability_status, u.is_active,
               (SELECT COUNT(*) FROM orders o WHERE o.delivery_man_id = u.id AND o.status = 'delivered') AS completed_deliveries
        FROM users u
        WHERE u.role = 'delivery'
          AND (u.rider_badge_id = ? OR u.phone = ? OR REPLACE(REPLACE(REPLACE(u.phone,' ',''),'-',''),'+','') LIKE ?)
        LIMIT 1
    ");
    $stmt->execute([strtoupper($q), $q, $cleanPhone ? '%' . $cleanPhone : 'NOMATCH']);
    $rider = $stmt->fetch();
    if (!$rider) {
        json_response(['ok' => false, 'verified' => false, 'error' => 'WARNING: No Utilify Company Delivery Man found with this License ID or Phone!'], 404);
    }
    json_response([
        'ok' => true,
        'verified' => ($rider['license_status'] === 'verified' && (int)$rider['is_active'] === 1),
        'rider' => $rider,
    ]);
}

// Public: Request a Call (from top bar or WhatsApp/Support modal)
if ($action === 'request_call' && $method === 'POST') {
    $user = current_user($pdo);
    $name = trim((string)($input['name'] ?? ($user['full_name'] ?? '')));
    $phone = trim((string)($input['phone'] ?? ($user['phone'] ?? '')));
    $topic = trim((string)($input['topic'] ?? 'Product / Order Inquiry'));
    $preferredTime = trim((string)($input['preferred_time'] ?? 'Anytime'));
    $notes = trim((string)($input['notes'] ?? ''));

    if ($name === '' || $phone === '') {
        json_response(['ok' => false, 'error' => 'Your name and phone number are required.'], 400);
    }

    $stmt = $pdo->prepare('INSERT INTO callback_requests (user_id, name, phone, topic, preferred_time, notes) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->execute([$user ? (int)$user['id'] : null, $name, $phone, $topic, $preferredTime, $notes]);
    $cbId = (int)$pdo->lastInsertId();

    notify_admins($pdo, null, 'New Call Back Request', "$name ($phone) requested a call regarding: $topic.", 'support');

    json_response([
        'ok' => true,
        'id' => $cbId,
        'message' => 'Call request received! Our team (' . SUPPORT_PHONE_DISPLAY . ') will call you shortly.',
    ], 201);
}

$user = require_auth($pdo);
$userId = (int)$user['id'];

if ($action === 'notifications') {
    $stmt = $pdo->prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30');
    $stmt->execute([$userId]);
    $rows = $stmt->fetchAll();
    $unread = 0;
    foreach ($rows as $r) {
        if (!(int)$r['is_read']) {
            $unread++;
        }
    }
    json_response(['ok' => true, 'notifications' => $rows, 'unread' => $unread]);
}

if ($action === 'mark_notifications_read' && $method === 'POST') {
    $nid = isset($input['id']) ? (int)$input['id'] : 0;
    if ($nid > 0) {
        $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')->execute([$nid, $userId]);
    } else {
        $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?')->execute([$userId]);
    }
    json_response(['ok' => true]);
}

// Admin-only endpoints
if ($user['role'] !== 'admin') {
    json_response(['ok' => false, 'error' => 'Admin permission required.'], 403);
}

if ($action === 'callbacks') {
    $rows = $pdo->query('SELECT * FROM callback_requests ORDER BY FIELD(status,"new","called","resolved"), created_at DESC')->fetchAll();
    json_response(['ok' => true, 'callbacks' => $rows]);
}

if ($action === 'update_callback' && $method === 'POST') {
    $id = (int)($input['id'] ?? 0);
    $status = trim((string)($input['status'] ?? 'called'));
    $adminNote = trim((string)($input['admin_note'] ?? ''));
    if (!in_array($status, ['new', 'called', 'resolved'], true)) {
        $status = 'called';
    }
    $pdo->prepare('UPDATE callback_requests SET status = ?, admin_note = ? WHERE id = ?')->execute([$status, $adminNote, $id]);
    json_response(['ok' => true, 'message' => 'Callback status updated.']);
}

if ($action === 'admin_overview') {
    $kpis = $pdo->query("
        SELECT
            COUNT(*) AS total_orders,
            SUM(status = 'pending') AS pending_orders,
            SUM(status IN ('confirmed','packed','assigned','picked_up','out_for_delivery')) AS active_orders,
            SUM(status = 'delivered') AS delivered_orders,
            COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
            COALESCE(SUM(CASE WHEN payment_status = 'cod_collected' THEN cod_collected_amount ELSE 0 END), 0) AS unsettled_cod
        FROM orders
    ")->fetch();

    $customerCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")->fetchColumn();
    $riderCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'delivery' AND is_active = 1")->fetchColumn();
    $availableRiders = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'delivery' AND is_active = 1 AND availability_status = 'available'")->fetchColumn();
    $newCallbacks = (int)$pdo->query("SELECT COUNT(*) FROM callback_requests WHERE status = 'new'")->fetchColumn();
    $lowStock = $pdo->query('SELECT id, name, sku, stock, price FROM products WHERE is_active = 1 AND stock <= 20 ORDER BY stock ASC LIMIT 8')->fetchAll();

    $catBreakdown = $pdo->query("
        SELECT c.name, COALESCE(SUM(oi.line_total), 0) AS revenue, COALESCE(SUM(oi.quantity), 0) AS units
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        LEFT JOIN order_items oi ON oi.product_id = p.id
        LEFT JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
        WHERE c.show_in_grid = 1
        GROUP BY c.id
        ORDER BY revenue DESC, c.display_order ASC
        LIMIT 6
    ")->fetchAll();

    $coupons = $pdo->query('SELECT * FROM coupons ORDER BY id DESC')->fetchAll();
    $customers = $pdo->query("
        SELECT u.id, u.full_name, u.email, u.phone, u.city, u.address, u.profile_image, u.last_login_at, u.login_count, u.created_at,
               COUNT(o.id) AS order_count,
               COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
        FROM users u
        LEFT JOIN orders o ON o.customer_id = u.id
        WHERE u.role = 'customer'
        GROUP BY u.id
        ORDER BY u.id DESC
    ")->fetchAll();

    $loginLogs = [];
    try {
        $loginLogs = $pdo->query("
            SELECT l.*, u.profile_image
            FROM login_logs l
            LEFT JOIN users u ON u.id = l.user_id
            ORDER BY l.id DESC
            LIMIT 40
        ")->fetchAll();
    } catch (Throwable $e) {
        $loginLogs = [];
    }

    $codSettlements = $pdo->query("
        SELECT o.id, o.order_code, o.cod_collected_amount, o.payment_status, o.delivered_at,
               dm.full_name AS rider_name, dm.phone AS rider_phone
        FROM orders o
        JOIN users dm ON dm.id = o.delivery_man_id
        WHERE o.payment_method = 'COD' AND o.payment_status IN ('cod_collected', 'settled')
        ORDER BY o.delivered_at DESC
    ")->fetchAll();

    json_response([
        'ok' => true,
        'kpis' => $kpis,
        'customer_count' => $customerCount,
        'rider_count' => $riderCount,
        'available_riders' => $availableRiders,
        'new_callbacks' => $newCallbacks,
        'low_stock' => $lowStock,
        'category_breakdown' => $catBreakdown,
        'coupons' => $coupons,
        'customers' => $customers,
        'login_logs' => $loginLogs,
        'cod_settlements' => $codSettlements,
    ]);
}

if ($action === 'manage_coupon' && $method === 'POST') {
    $sub = $input['sub'] ?? 'create';
    if ($sub === 'toggle') {
        $id = (int)($input['id'] ?? 0);
        $pdo->prepare('UPDATE coupons SET is_active = IF(is_active = 1, 0, 1) WHERE id = ?')->execute([$id]);
        json_response(['ok' => true, 'message' => 'Coupon status toggled.']);
    }
    if ($sub === 'delete') {
        $id = (int)($input['id'] ?? 0);
        $pdo->prepare('DELETE FROM coupons WHERE id = ?')->execute([$id]);
        json_response(['ok' => true, 'message' => 'Coupon deleted.']);
    }
    $id = (int)($input['id'] ?? 0);
    $code = strtoupper(trim((string)($input['code'] ?? '')));
    $type = ($input['discount_type'] ?? 'percent') === 'fixed' ? 'fixed' : 'percent';
    $val = (float)($input['discount_value'] ?? 0);
    $minAmt = max(0, (float)($input['min_order_amount'] ?? 0));
    $exp = trim((string)($input['expires_at'] ?? '')) ?: '2027-12-31';
    if ($code === '' || $val <= 0) {
        json_response(['ok' => false, 'error' => 'Valid coupon code and discount value > 0 required.'], 400);
    }
    if ($sub === 'update' && $id > 0) {
        $pdo->prepare('UPDATE coupons SET code = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, expires_at = ? WHERE id = ?')
            ->execute([$code, $type, $val, $minAmt, $exp, $id]);
        json_response(['ok' => true, 'message' => "Coupon $code updated!"]);
    }
    $pdo->prepare('INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active, expires_at) VALUES (?, ?, ?, ?, 1, ?)')
        ->execute([$code, $type, $val, $minAmt, $exp]);
    json_response(['ok' => true, 'message' => "Coupon $code created!"]);
}

if ($action === 'manage_rider' && $method === 'POST') {
    $sub = $input['sub'] ?? 'toggle';
    if ($sub === 'verify_license') {
        $id = (int)($input['id'] ?? 0);
        $status = trim((string)($input['license_status'] ?? 'verified'));
        if (!in_array($status, ['verified', 'pending', 'suspended'], true)) {
            $status = 'verified';
        }
        $badge = generate_rider_badge_id($id);
        $pdo->prepare("UPDATE users SET license_status = ?, rider_badge_id = COALESCE(rider_badge_id, ?), license_issued_at = COALESCE(license_issued_at, NOW()), license_expires_at = COALESCE(license_expires_at, DATE_ADD(CURDATE(), INTERVAL 2 YEAR)) WHERE id = ? AND role = 'delivery'")
            ->execute([$status, $badge, $id]);
        create_notification($pdo, $id, null, 'Company License Status: ' . strtoupper($status), "Admin updated your Official Utilify Company Delivery License status to " . strtoupper($status) . ".", 'support');
        json_response(['ok' => true, 'message' => "Rider license marked as $status."]);
    }
    if ($sub === 'toggle') {
        $id = (int)($input['id'] ?? 0);
        $pdo->prepare("UPDATE users SET is_active = IF(is_active = 1, 0, 1) WHERE id = ? AND role = 'delivery'")->execute([$id]);
        json_response(['ok' => true, 'message' => 'Rider status updated.']);
    }
    $name = trim((string)($input['full_name'] ?? ''));
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $phone = trim((string)($input['phone'] ?? ''));
    $vehicle = trim((string)($input['vehicle_type'] ?? 'Motorbike'));
    $nid = trim((string)($input['nid_or_dl_number'] ?? 'NID-VERIFIED'));
    $pass = (string)($input['password'] ?? 'Rider@123');
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $phone === '') {
        json_response(['ok' => false, 'error' => 'Name, email, and phone required.'], 400);
    }
    $pdo->prepare('INSERT INTO users (full_name, email, phone, password_hash, role, city, profile_image, vehicle_type, nid_or_dl_number, license_status, license_issued_at, license_expires_at, availability_status, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), DATE_ADD(CURDATE(), INTERVAL 2 YEAR), ?, ?)')
        ->execute([$name, $email, $phone, password_hash($pass, PASSWORD_BCRYPT), 'delivery', 'Dhaka', 'assets/img/avatars/rider-1.jpg', $vehicle, $nid, 'verified', 'available', '#1d4ed8']);
    $newRid = (int)$pdo->lastInsertId();
    $badge = generate_rider_badge_id($newRid);
    $pdo->prepare('UPDATE users SET rider_badge_id = ? WHERE id = ?')->execute([$badge, $newRid]);
    json_response(['ok' => true, 'message' => "Rider $name added & verified (License: $badge)!"]);
}

json_response(['ok' => false, 'error' => 'Invalid support action.'], 400);
