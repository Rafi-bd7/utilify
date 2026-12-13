<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

    if ($id > 0) {
        $stmt = $pdo->prepare('
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.nav_group
            FROM products p
            JOIN categories c ON c.id = p.category_id
            WHERE p.id = ? LIMIT 1
        ');
        $stmt->execute([$id]);
        $product = $stmt->fetch();
        if (!$product) {
            json_response(['ok' => false, 'error' => 'Product not found.'], 404);
        }
        $product['variants'] = normalize_product_variants($product);

        $revStmt = $pdo->prepare('
            SELECT r.id, r.rating, r.comment, r.created_at, u.full_name, u.avatar_color
            FROM reviews r
            JOIN users u ON u.id = r.user_id
            WHERE r.product_id = ?
            ORDER BY r.created_at DESC
            LIMIT 20
        ');
        $revStmt->execute([$id]);
        $product['reviews'] = $revStmt->fetchAll();

        $relStmt = $pdo->prepare('
            SELECT p.*, c.name AS category_name, c.slug AS category_slug
            FROM products p
            JOIN categories c ON c.id = p.category_id
            WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
            ORDER BY p.sales_count DESC
            LIMIT 4
        ');
        $relStmt->execute([(int)$product['category_id'], $id]);
        $related = $relStmt->fetchAll();

        json_response(['ok' => true, 'product' => $product, 'related' => $related]);
    }

    // Fetch categories with active product counts
    $categories = $pdo->query('
        SELECT c.*, COUNT(p.id) AS product_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
        GROUP BY c.id
        ORDER BY c.display_order ASC, c.id ASC
    ')->fetchAll();

    $where = ['1=1'];
    $params = [];

    $includeInactive = ($_GET['include_inactive'] ?? '') === '1';
    $user = current_user($pdo);
    if (!$includeInactive || !$user || $user['role'] !== 'admin') {
        $where[] = 'p.is_active = 1';
    }

    if (!empty($_GET['category'])) {
        $where[] = 'c.slug = ?';
        $params[] = trim((string)$_GET['category']);
    }

    if (!empty($_GET['nav_group'])) {
        $where[] = 'c.nav_group = ?';
        $params[] = trim((string)$_GET['nav_group']);
    }

    if (!empty($_GET['brand'])) {
        $where[] = 'p.brand = ?';
        $params[] = trim((string)$_GET['brand']);
    }

    if (($_GET['own_brand'] ?? '') === '1') {
        $where[] = 'p.is_own_brand = 1';
    }

    $tab = $_GET['tab'] ?? 'all';
    if ($tab === 'top_sales') {
        $where[] = 'p.is_top_sale = 1';
    } elseif ($tab === 'new_arrivals') {
        $where[] = 'p.is_new_arrival = 1';
    } elseif ($tab === 'featured') {
        $where[] = 'p.is_featured = 1';
    }

    if (!empty($_GET['q'])) {
        $q = '%' . trim((string)$_GET['q']) . '%';
        $where[] = '(p.name LIKE ? OR p.brand LIKE ? OR p.short_description LIKE ? OR c.name LIKE ? OR p.sku LIKE ?)';
        array_push($params, $q, $q, $q, $q, $q);
    }

    $sort = $_GET['sort'] ?? 'default';
    $orderSql = match ($sort) {
        'price_asc' => 'p.price ASC',
        'price_desc' => 'p.price DESC',
        'newest' => 'p.id DESC',
        'popular' => 'p.sales_count DESC, p.id ASC',
        default => '(p.id > 51) DESC, (CASE WHEN p.id > 51 THEN 0 ELSE p.id END) ASC, p.id DESC',
    };

    $sql = '
        SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.nav_group
        FROM products p
        JOIN categories c ON c.id = p.category_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY ' . $orderSql;

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    foreach ($rows as &$r) {
        $vars = normalize_product_variants($r);
        $r['variants'] = $vars;
        if (count($vars) > 0) {
            $prices = array_map(fn($v) => (float)$v['price'], $vars);
            $r['price_min'] = min($prices);
            $r['price_max'] = max($prices);
        } else {
            $r['price_min'] = (float)$r['price'];
            $r['price_max'] = (float)$r['price'];
        }
    }

    json_response([
        'ok' => true,
        'categories' => $categories,
        'products' => $rows,
        'total' => count($rows),
    ]);
}

// POST actions
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

if ($action === 'add_review') {
    $user = require_auth($pdo);
    $productId = (int)($input['product_id'] ?? 0);
    $rating = max(1, min(5, (int)($input['rating'] ?? 5)));
    $comment = trim((string)($input['comment'] ?? ''));

    if ($productId <= 0 || $comment === '') {
        json_response(['ok' => false, 'error' => 'Rating and comment are required.'], 400);
    }

    $stmt = $pdo->prepare('INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)');
    $stmt->execute([$productId, (int)$user['id'], $rating, $comment]);

    $avgStmt = $pdo->prepare('SELECT ROUND(AVG(rating), 2) FROM reviews WHERE product_id = ?');
    $avgStmt->execute([$productId]);
    $avg = (float)$avgStmt->fetchColumn();
    $pdo->prepare('UPDATE products SET rating_avg = ? WHERE id = ?')->execute([$avg ?: 4.8, $productId]);

    json_response(['ok' => true, 'message' => 'Review added!', 'rating_avg' => $avg]);
}

// Admin product management
$admin = require_auth($pdo, ['admin']);

if ($action === 'upload_image') {
    if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        json_response(['ok' => false, 'error' => 'Please select a valid image file.'], 400);
    }
    $file = $_FILES['image'];
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
        json_response(['ok' => false, 'error' => 'Only JPG, PNG, or WEBP images are allowed.'], 400);
    }
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        json_response(['ok' => false, 'error' => 'Invalid image MIME type.'], 400);
    }
    $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'img' . DIRECTORY_SEPARATOR . 'uploads';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }
    $filename = 'prod_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $target = $uploadDir . DIRECTORY_SEPARATOR . $filename;
    if (!move_uploaded_file($file['tmp_name'], $target)) {
        json_response(['ok' => false, 'error' => 'Failed to save uploaded image.'], 500);
    }
    json_response(['ok' => true, 'image_url' => 'assets/img/uploads/' . $filename]);
}

if ($action === 'create' || $action === 'update') {
    $id = (int)($input['id'] ?? 0);
    $categoryId = (int)($input['category_id'] ?? 0);
    $name = trim((string)($input['name'] ?? ''));
    $brand = trim((string)($input['brand'] ?? 'Trading')) ?: 'Trading';
    $isOwnBrand = !empty($input['is_own_brand']) ? 1 : 0;
    $price = (float)($input['price'] ?? 0);
    $originalPrice = !empty($input['original_price']) ? (float)$input['original_price'] : null;
    $stock = max(0, (int)($input['stock'] ?? 20));
    $unit = trim((string)($input['unit'] ?? 'pcs')) ?: 'pcs';
    $shortDesc = trim((string)($input['short_description'] ?? ''));
    $desc = trim((string)($input['description'] ?? $shortDesc));
    $imageUrl = trim((string)($input['image_url'] ?? 'assets/img/products/pad-lock-obround.jpg'));
    $cardStyle = ($input['card_style'] ?? 'direct') === 'view' ? 'view' : 'direct';
    $isTopSale = !empty($input['is_top_sale']) ? 1 : 0;
    $isNewArrival = !empty($input['is_new_arrival']) ? 1 : 0;
    $isFeatured = !empty($input['is_featured']) ? 1 : 0;
    $isActive = isset($input['is_active']) ? ((int)$input['is_active'] ? 1 : 0) : 1;

    $variantsRaw = $input['variants'] ?? [];
    $variantsArr = [];
    if (is_string($variantsRaw)) {
        // Supports "500 ml:165:195, 1 Litre:295:345" or "500 ml, 1 Litre"
        foreach (array_filter(array_map('trim', explode(',', $variantsRaw))) as $chunk) {
            $parts = array_map('trim', explode(':', $chunk));
            if ($parts[0] !== '') {
                $vp = isset($parts[1]) && (float)$parts[1] > 0 ? (float)$parts[1] : $price;
                $vop = isset($parts[2]) && (float)$parts[2] > 0 ? (float)$parts[2] : $originalPrice;
                $variantsArr[] = ['label' => $parts[0], 'price' => $vp, 'original_price' => $vop];
            }
        }
    } elseif (is_array($variantsRaw)) {
        foreach ($variantsRaw as $item) {
            if (is_array($item) && !empty(trim((string)($item['label'] ?? '')))) {
                $vp = !empty($item['price']) && (float)$item['price'] > 0 ? (float)$item['price'] : $price;
                $vop = !empty($item['original_price']) && (float)$item['original_price'] > 0 ? (float)$item['original_price'] : null;
                $variantsArr[] = ['label' => trim((string)$item['label']), 'price' => $vp, 'original_price' => $vop];
            } elseif (is_string($item) && trim($item) !== '') {
                $variantsArr[] = ['label' => trim($item), 'price' => $price, 'original_price' => $originalPrice];
            }
        }
    }
    if (!empty($variantsArr) && $price <= 0) {
        $price = (float)$variantsArr[0]['price'];
    }
    $variantsJson = !empty($variantsArr) ? json_encode($variantsArr, JSON_UNESCAPED_UNICODE) : null;
    $badgeText = $isOwnBrand ? 'OWN BRAND' : null;

    if ($categoryId <= 0 || $name === '' || $price <= 0) {
        json_response(['ok' => false, 'error' => 'Category, product name, and price > 0 are required.'], 400);
    }

    if ($action === 'create') {
        $rand = bin2hex(random_bytes(3));
        $slug = slugify($name) . '-' . $rand;
        $sku = trim((string)($input['sku'] ?? '')) ?: ('UM-' . strtoupper($rand));
        $stmt = $pdo->prepare('
            INSERT INTO products (
                category_id, name, slug, sku, brand, is_own_brand, price, original_price, stock, unit,
                short_description, description, variants_json, card_style, image_url, badge_text,
                is_top_sale, is_new_arrival, is_featured, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $categoryId, $name, $slug, $sku, $brand, $isOwnBrand, $price, $originalPrice, $stock, $unit,
            $shortDesc, $desc, $variantsJson, $cardStyle, $imageUrl, $badgeText,
            $isTopSale, $isNewArrival, $isFeatured, $isActive
        ]);
        json_response(['ok' => true, 'message' => 'Product added to catalog!', 'id' => (int)$pdo->lastInsertId()], 201);
    } else {
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Product ID is required for update.'], 400);
        }
        $stmt = $pdo->prepare('
            UPDATE products SET
                category_id = ?, name = ?, brand = ?, is_own_brand = ?, price = ?, original_price = ?,
                stock = ?, unit = ?, short_description = ?, description = ?, variants_json = ?,
                card_style = ?, image_url = ?, badge_text = ?, is_top_sale = ?, is_new_arrival = ?,
                is_featured = ?, is_active = ?
            WHERE id = ?
        ');
        $stmt->execute([
            $categoryId, $name, $brand, $isOwnBrand, $price, $originalPrice,
            $stock, $unit, $shortDesc, $desc, $variantsJson,
            $cardStyle, $imageUrl, $badgeText, $isTopSale, $isNewArrival,
            $isFeatured, $isActive, $id
        ]);
        json_response(['ok' => true, 'message' => 'Product updated successfully.']);
    }
}

if ($action === 'delete') {
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) {
        json_response(['ok' => false, 'error' => 'Invalid product ID.'], 400);
    }
    $pdo->prepare('UPDATE products SET is_active = 0 WHERE id = ?')->execute([$id]);
    json_response(['ok' => true, 'message' => 'Product archived from storefront.']);
}

if ($action === 'restore') {
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) {
        json_response(['ok' => false, 'error' => 'Invalid product ID.'], 400);
    }
    $pdo->prepare('UPDATE products SET is_active = 1 WHERE id = ?')->execute([$id]);
    json_response(['ok' => true, 'message' => 'Product restored to storefront.']);
}

json_response(['ok' => false, 'error' => 'Invalid product action.'], 400);
