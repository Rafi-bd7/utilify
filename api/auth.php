<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET' && ($action === '' || $action === 'me')) {
    $user = current_user($pdo);
    $cartCount = 0;
    $wishlistIds = [];
    $unreadNotifications = 0;

    if ($user) {
        $st = $pdo->prepare('SELECT COALESCE(SUM(quantity), 0) FROM cart_items WHERE user_id = ?');
        $st->execute([(int)$user['id']]);
        $cartCount = (int)$st->fetchColumn();

        $wst = $pdo->prepare('SELECT product_id FROM wishlists WHERE user_id = ?');
        $wst->execute([(int)$user['id']]);
        $wishlistIds = array_map('intval', $wst->fetchAll(PDO::FETCH_COLUMN));

        $nst = $pdo->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0');
        $nst->execute([(int)$user['id']]);
        $unreadNotifications = (int)$nst->fetchColumn();
    }

    json_response([
        'ok' => true,
        'user' => $user,
        'cart_count' => $cartCount,
        'wishlist_ids' => $wishlistIds,
        'unread_notifications' => $unreadNotifications,
        'support' => [
            'phone_display' => SUPPORT_PHONE_DISPLAY,
            'phone_raw' => SUPPORT_PHONE_RAW,
            'whatsapp' => WHATSAPP_NUMBER,
        ],
    ]);
}

if ($method !== 'POST') {
    json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

if ($action === 'login') {
    $identifier = trim((string)($input['email'] ?? $input['identifier'] ?? ''));
    $password = (string)($input['password'] ?? '');
    $portal = trim((string)($input['portal'] ?? 'user')); // 'admin' | 'user'

    if ($identifier === '' || $password === '') {
        json_response(['ok' => false, 'error' => 'Email/phone and password are required.'], 400);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1');
    $stmt->execute([$identifier, $identifier]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['ok' => false, 'error' => 'Invalid email/phone or password.'], 401);
    }
    if (!(int)$user['is_active']) {
        json_response(['ok' => false, 'error' => 'Your account has been suspended. Contact support ' . SUPPORT_PHONE_DISPLAY], 403);
    }

    // Admin can sign in from any login page; admin-login.html still restricts to admin accounts only
    if ($portal === 'admin' && $user['role'] !== 'admin') {
        json_response(['ok' => false, 'error' => 'Access denied. Only authorized Admin accounts can sign in here.'], 403);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$user['id'];
    $_SESSION['user_role'] = $user['role'];

    record_user_activity($pdo, (int)$user['id'], (string)$user['full_name'], (string)$user['email'], (string)$user['phone'], (string)$user['role'], 'login');

    if (!empty($input['guest_cart']) && is_array($input['guest_cart'])) {
        $mergeStmt = $pdo->prepare('
            INSERT INTO cart_items (user_id, product_id, variant, quantity)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE quantity = LEAST(99, quantity + VALUES(quantity))
        ');
        foreach ($input['guest_cart'] as $item) {
            $pid = (int)($item['product_id'] ?? 0);
            $qty = max(1, min(99, (int)($item['quantity'] ?? 1)));
            $var = substr(trim((string)($item['variant'] ?? '')), 0, 80);
            if ($pid > 0) {
                try {
                    $mergeStmt->execute([(int)$user['id'], $pid, $var, $qty]);
                } catch (Throwable $e) {
                    // Ignore invalid product IDs
                }
            }
        }
    }

    unset($user['password_hash']);
    $redirectMap = [
        'admin' => 'admin-dashboard.html',
        'delivery' => 'delivery-dashboard.html',
        'customer' => 'customer-dashboard.html',
    ];

    json_response([
        'ok' => true,
        'message' => 'Logged in successfully as ' . ucfirst($user['role']),
        'user' => $user,
        'redirect' => $redirectMap[$user['role']] ?? 'index.html',
    ]);
}

if ($action === 'register') {
    // Supports both multipart/form-data (with avatar file upload) and JSON
    $data = !empty($_POST) ? $_POST : $input;
    $fullName = trim((string)($data['full_name'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $phone = trim((string)($data['phone'] ?? ''));
    $password = (string)($data['password'] ?? '');
    $role = trim((string)($data['role'] ?? 'customer'));
    $city = trim((string)($data['city'] ?? 'Dhaka')) ?: 'Dhaka';
    $address = trim((string)($data['address'] ?? ''));
    $vehicleType = trim((string)($data['vehicle_type'] ?? ''));
    $nidOrDl = trim((string)($data['nid_or_dl_number'] ?? ''));

    // Security: self-registration allows ONLY customer or delivery (never admin)
    if (!in_array($role, ['customer', 'delivery'], true)) {
        $role = 'customer';
    }
    if ($fullName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $phone === '' || strlen($password) < 6) {
        json_response(['ok' => false, 'error' => 'Please enter valid name, email, phone, and password (6+ chars).'], 400);
    }
    if ($role === 'delivery' && ($vehicleType === '' || $nidOrDl === '')) {
        json_response(['ok' => false, 'error' => 'Delivery Riders must provide Vehicle Type and NID / Driving License number for verification.'], 400);
    }

    $chk = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $chk->execute([$email]);
    if ($chk->fetch()) {
        json_response(['ok' => false, 'error' => 'An account with this email already exists.'], 409);
    }

    $avatarPath = null;
    try {
        $avatarPath = save_uploaded_avatar('avatar');
    } catch (RuntimeException $e) {
        json_response(['ok' => false, 'error' => $e->getMessage()], 400);
    }

    if (!$avatarPath) {
        $avatarPath = $role === 'delivery' ? 'assets/img/avatars/rider-1.jpg' : 'assets/img/avatars/customer-1.jpg';
    }

    $colors = ['#c85012', '#0d9488', '#1d4ed8', '#7c3aed', '#0d2235'];
    $avatarColor = $colors[array_rand($colors)];
    $hash = password_hash($password, PASSWORD_BCRYPT);

    $licenseStatus = $role === 'delivery' ? 'pending' : 'none';
    $issuedAt = $role === 'delivery' ? date('Y-m-d H:i:s') : null;
    $expiresAt = $role === 'delivery' ? date('Y-m-d', strtotime('+2 years')) : null;

    $stmt = $pdo->prepare('
        INSERT INTO users (
            full_name, email, phone, password_hash, role, city, address, profile_image,
            vehicle_type, nid_or_dl_number, license_status, license_issued_at, license_expires_at,
            availability_status, avatar_color
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        $fullName,
        $email,
        $phone,
        $hash,
        $role,
        $city,
        $address,
        $avatarPath,
        $role === 'delivery' ? $vehicleType : null,
        $role === 'delivery' ? $nidOrDl : null,
        $licenseStatus,
        $issuedAt,
        $expiresAt,
        'available',
        $avatarColor,
    ]);
    $newId = (int)$pdo->lastInsertId();

    $badgeId = null;
    if ($role === 'delivery') {
        $badgeId = generate_rider_badge_id($newId);
        $pdo->prepare('UPDATE users SET rider_badge_id = ? WHERE id = ?')->execute([$badgeId, $newId]);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = $newId;
    $_SESSION['user_role'] = $role;

    record_user_activity($pdo, $newId, $fullName, $email, $phone, $role, 'register');

    if ($role === 'delivery') {
        notify_admins($pdo, null, 'New Rider Registered (Verify License)', "$fullName ($phone) registered with License $badgeId. Review & approve in Delivery Riders.", 'support');
        create_notification($pdo, $newId, null, "Company License $badgeId Issued (Pending Approval)", 'Admin will verify your NID/Driving License shortly so you can receive parcel assignments.', 'support');
    } else {
        notify_admins($pdo, null, 'New Customer Registered', "$fullName ($phone / $email) created a customer account.", 'support');
        create_notification($pdo, $newId, null, 'Welcome to Utilify!', 'Use code WELCOME50 for BDT 50 off your first order.', 'order');
    }

    $user = current_user($pdo);
    json_response([
        'ok' => true,
        'message' => $role === 'delivery' ? "Rider account created! License ID: $badgeId (Pending Admin Verification)" : 'Account created successfully!',
        'user' => $user,
        'redirect' => $role === 'delivery' ? 'delivery-dashboard.html' : 'customer-dashboard.html',
    ], 201);
}

if ($action === 'upload_avatar') {
    $user = require_auth($pdo);
    try {
        $avatarPath = save_uploaded_avatar('avatar');
    } catch (RuntimeException $e) {
        json_response(['ok' => false, 'error' => $e->getMessage()], 400);
    }
    if (!$avatarPath) {
        json_response(['ok' => false, 'error' => 'Please choose an image file to upload.'], 400);
    }
    $pdo->prepare('UPDATE users SET profile_image = ? WHERE id = ?')->execute([$avatarPath, (int)$user['id']]);
    json_response([
        'ok' => true,
        'message' => 'Profile picture updated!',
        'profile_image' => $avatarPath,
        'user' => current_user($pdo),
    ]);
}

if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
    json_response(['ok' => true, 'message' => 'Logged out successfully.']);
}

if ($action === 'update_profile') {
    $user = require_auth($pdo);
    $fullName = trim((string)($input['full_name'] ?? $user['full_name']));
    $phone = trim((string)($input['phone'] ?? $user['phone']));
    $city = trim((string)($input['city'] ?? $user['city']));
    $address = trim((string)($input['address'] ?? (string)$user['address']));
    $vehicleType = trim((string)($input['vehicle_type'] ?? (string)$user['vehicle_type']));
    $nidOrDl = trim((string)($input['nid_or_dl_number'] ?? (string)$user['nid_or_dl_number']));
    $availability = trim((string)($input['availability_status'] ?? $user['availability_status']));

    if (!in_array($availability, ['available', 'busy', 'offline'], true)) {
        $availability = $user['availability_status'];
    }

    $stmt = $pdo->prepare('UPDATE users SET full_name = ?, phone = ?, city = ?, address = ?, vehicle_type = ?, nid_or_dl_number = ?, availability_status = ? WHERE id = ?');
    $stmt->execute([
        $fullName ?: $user['full_name'],
        $phone ?: $user['phone'],
        $city ?: 'Dhaka',
        $address,
        $user['role'] === 'delivery' ? $vehicleType : null,
        $user['role'] === 'delivery' ? $nidOrDl : null,
        $availability,
        (int)$user['id'],
    ]);

    json_response(['ok' => true, 'message' => 'Profile updated.', 'user' => current_user($pdo)]);
}

json_response(['ok' => false, 'error' => 'Invalid auth action.'], 400);
