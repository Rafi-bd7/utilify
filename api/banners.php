<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $includeInactive = ($_GET['include_inactive'] ?? '') === '1';
    $user = current_user($pdo);
    $sql = 'SELECT * FROM hero_banners';
    if (!$includeInactive || !$user || $user['role'] !== 'admin') {
        $sql .= ' WHERE is_active = 1';
    }
    $sql .= ' ORDER BY display_order ASC, id ASC';

    $banners = $pdo->query($sql)->fetchAll();

    // Hydrate featured product cards for each banner
    $prodStmt = $pdo->prepare('SELECT id, name, slug, price, image_url FROM products WHERE id = ? AND is_active = 1 LIMIT 1');
    foreach ($banners as &$b) {
        $ids = $b['product_ids_json'] ? (json_decode($b['product_ids_json'], true) ?: []) : [];
        $prods = [];
        foreach ($ids as $pid) {
            $prodStmt->execute([(int)$pid]);
            if ($row = $prodStmt->fetch()) {
                $prods[] = $row;
            }
        }
        $b['product_ids'] = array_map('intval', $ids);
        $b['featured_products'] = $prods;
    }

    // Load Campaign Offer Card settings + linked live coupons
    $campaign = [
        'badge' => 'Campaign Offer',
        'title' => 'Smart Utility Deals',
        'primary_coupon_id' => 0,
        'secondary_coupon_id' => 0,
        'custom_note' => '',
        'cta_text' => 'View Featured Offers',
        'target_tab' => 'featured',
        'primary_coupon' => null,
        'secondary_coupon' => null,
    ];
    try {
        $sStmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'campaign_offer' LIMIT 1");
        $sStmt->execute();
        $raw = $sStmt->fetchColumn();
        if ($raw) {
            $dec = json_decode((string)$raw, true);
            if (is_array($dec)) {
                $campaign = array_merge($campaign, $dec);
            }
        }
        $cpStmt = $pdo->prepare('SELECT id, code, discount_type, discount_value, min_order_amount, is_active, expires_at FROM coupons WHERE id = ? AND is_active = 1 LIMIT 1');
        if (!empty($campaign['primary_coupon_id'])) {
            $cpStmt->execute([(int)$campaign['primary_coupon_id']]);
            $campaign['primary_coupon'] = $cpStmt->fetch() ?: null;
        }
        if (!empty($campaign['secondary_coupon_id'])) {
            $cpStmt->execute([(int)$campaign['secondary_coupon_id']]);
            $campaign['secondary_coupon'] = $cpStmt->fetch() ?: null;
        }
    } catch (Throwable $e) {
        // Keep defaults gracefully
    }

    json_response(['ok' => true, 'banners' => $banners, 'campaign_offer' => $campaign]);
}

if ($method !== 'POST') {
    json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

$admin = require_auth($pdo, ['admin']);
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

if ($action === 'save_campaign') {
    $data = [
        'badge' => trim((string)($input['badge'] ?? 'Campaign Offer')) ?: 'Campaign Offer',
        'title' => trim((string)($input['title'] ?? 'Smart Utility Deals')) ?: 'Smart Utility Deals',
        'primary_coupon_id' => (int)($input['primary_coupon_id'] ?? 0),
        'secondary_coupon_id' => (int)($input['secondary_coupon_id'] ?? 0),
        'custom_note' => trim((string)($input['custom_note'] ?? '')),
        'cta_text' => trim((string)($input['cta_text'] ?? 'View Featured Offers')) ?: 'View Featured Offers',
        'target_tab' => in_array($input['target_tab'] ?? 'featured', ['featured', 'new_arrivals', 'top_sales', 'all'], true) ? $input['target_tab'] : 'featured',
    ];
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    $pdo->prepare("
        INSERT INTO site_settings (setting_key, setting_value) VALUES ('campaign_offer', ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
    ")->execute([$json]);
    json_response(['ok' => true, 'message' => 'Campaign Offer card updated live for all customers!', 'campaign_offer' => $data]);
}

if ($action === 'upload_banner') {
    if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        json_response(['ok' => false, 'error' => 'Please choose a valid banner image file.'], 400);
    }
    $file = $_FILES['image'];
    if ((int)$file['size'] > 8 * 1024 * 1024) {
        json_response(['ok' => false, 'error' => 'Poster image must be under 8 MB.'], 400);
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
        json_response(['ok' => false, 'error' => 'Only JPG, PNG, or WEBP poster images are allowed.'], 400);
    }
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'img' . DIRECTORY_SEPARATOR . 'banners';
    if (!is_dir($dir)) {
        mkdir($dir, 0775, true);
    }
    $fname = 'banner_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extMap[$mime];
    if (!move_uploaded_file($file['tmp_name'], $dir . DIRECTORY_SEPARATOR . $fname)) {
        json_response(['ok' => false, 'error' => 'Could not save uploaded poster image.'], 500);
    }
    json_response(['ok' => true, 'image_url' => 'assets/img/banners/' . $fname]);
}

if ($action === 'create' || $action === 'update') {
    $id = (int)($input['id'] ?? 0);
    $title = trim((string)($input['title'] ?? ''));
    $subtitle = trim((string)($input['subtitle'] ?? ''));
    $badgeText = trim((string)($input['badge_text'] ?? 'CAMPAIGN'));
    $slideType = trim((string)($input['slide_type'] ?? 'promo'));
    if (!in_array($slideType, ['car_kit', 'promo', 'image_poster'], true)) {
        $slideType = 'promo';
    }
    $imageUrl = trim((string)($input['image_url'] ?? ''));
    $bgGradient = trim((string)($input['bg_gradient'] ?? 'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)'));
    $ctaText = trim((string)($input['cta_text'] ?? 'Shop Now')) ?: 'Shop Now';
    $actionType = trim((string)($input['action_type'] ?? 'tab'));
    if (!in_array($actionType, ['category', 'product', 'tab', 'own_brand', 'url'], true)) {
        $actionType = 'tab';
    }
    $actionValue = trim((string)($input['action_value'] ?? 'featured'));
    $showOverlay = isset($input['show_overlay']) ? ((int)$input['show_overlay'] ? 1 : 0) : 1;
    $displayOrder = (int)($input['display_order'] ?? 10);
    $isActive = isset($input['is_active']) ? ((int)$input['is_active'] ? 1 : 0) : 1;

    $pidsRaw = $input['product_ids'] ?? [];
    if (is_string($pidsRaw)) {
        $pids = array_values(array_filter(array_map('intval', explode(',', $pidsRaw))));
    } elseif (is_array($pidsRaw)) {
        $pids = array_values(array_filter(array_map('intval', $pidsRaw)));
    } else {
        $pids = [];
    }
    $pidsJson = !empty($pids) ? json_encode(array_slice($pids, 0, 6)) : null;

    if ($title === '') {
        json_response(['ok' => false, 'error' => 'Poster title / campaign name is required.'], 400);
    }
    if ($slideType === 'image_poster' && $imageUrl === '') {
        json_response(['ok' => false, 'error' => 'Please upload or enter a poster image URL for Image Poster type.'], 400);
    }

    if ($action === 'create') {
        $stmt = $pdo->prepare('
            INSERT INTO hero_banners (
                title, subtitle, badge_text, slide_type, image_url, bg_gradient,
                cta_text, action_type, action_value, product_ids_json, show_overlay, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $title, $subtitle, $badgeText, $slideType, $imageUrl ?: null, $bgGradient,
            $ctaText, $actionType, $actionValue, $pidsJson, $showOverlay, $displayOrder, $isActive
        ]);
        json_response(['ok' => true, 'message' => 'Hero poster added to homepage!', 'id' => (int)$pdo->lastInsertId()], 201);
    } else {
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Poster ID is required for update.'], 400);
        }
        $stmt = $pdo->prepare('
            UPDATE hero_banners SET
                title = ?, subtitle = ?, badge_text = ?, slide_type = ?, image_url = ?, bg_gradient = ?,
                cta_text = ?, action_type = ?, action_value = ?, product_ids_json = ?, show_overlay = ?,
                display_order = ?, is_active = ?
            WHERE id = ?
        ');
        $stmt->execute([
            $title, $subtitle, $badgeText, $slideType, $imageUrl ?: null, $bgGradient,
            $ctaText, $actionType, $actionValue, $pidsJson, $showOverlay,
            $displayOrder, $isActive, $id
        ]);
        json_response(['ok' => true, 'message' => 'Hero poster updated!']);
    }
}

if ($action === 'toggle') {
    $id = (int)($input['id'] ?? 0);
    $pdo->prepare('UPDATE hero_banners SET is_active = IF(is_active = 1, 0, 1) WHERE id = ?')->execute([$id]);
    json_response(['ok' => true, 'message' => 'Poster visibility updated.']);
}

if ($action === 'delete') {
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) {
        json_response(['ok' => false, 'error' => 'Invalid poster ID.'], 400);
    }
    $pdo->prepare('DELETE FROM hero_banners WHERE id = ?')->execute([$id]);
    json_response(['ok' => true, 'message' => 'Hero poster deleted from homepage.']);
}

json_response(['ok' => false, 'error' => 'Invalid banner action.'], 400);
