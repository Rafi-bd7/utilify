<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

if ($action === 'validate_coupon') {
    $code = strtoupper(trim((string)($input['code'] ?? $_GET['code'] ?? '')));
    $subtotal = (float)($input['subtotal'] ?? $_GET['subtotal'] ?? 0);
    if ($code === '') {
        json_response(['ok' => false, 'error' => 'Enter a coupon code.'], 400);
    }
    $stmt = $pdo->prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([$code]);
    $coupon = $stmt->fetch();
    if (!$coupon) {
        json_response(['ok' => false, 'error' => 'Invalid or inactive coupon code.'], 404);
    }
    if ($coupon['expires_at'] && $coupon['expires_at'] < date('Y-m-d')) {
        json_response(['ok' => false, 'error' => 'This coupon has expired.'], 400);
    }
    if ($subtotal < (float)$coupon['min_order_amount']) {
        json_response([
            'ok' => false,
            'error' => 'Minimum order BDT ' . number_format((float)$coupon['min_order_amount'], 0) . ' required for ' . $code,
        ], 400);
    }
    $discount = $coupon['discount_type'] === 'percent'
        ? round($subtotal * ((float)$coupon['discount_value'] / 100), 2)
        : min($subtotal, (float)$coupon['discount_value']);

    json_response([
        'ok' => true,
        'coupon' => $coupon,
        'discount_amount' => $discount,
        'message' => "Coupon $code applied! Saved BDT " . number_format($discount, 0),
    ]);
}

$user = require_auth($pdo);
$userId = (int)$user['id'];

if ($method === 'GET') {
    $stmt = $pdo->prepare('
        SELECT ci.id, ci.product_id, ci.variant, ci.quantity,
               p.name, p.price, p.original_price, p.variants_json, p.image_url, p.stock, p.brand, p.sku
        FROM cart_items ci
        JOIN products p ON p.id = ci.product_id
        WHERE ci.user_id = ? AND p.is_active = 1
        ORDER BY ci.created_at DESC
    ');
    $stmt->execute([$userId]);
    $items = $stmt->fetchAll();
    foreach ($items as &$it) {
        $resolved = resolve_product_variant_price($it, (string)$it['variant']);
        $it['variant'] = $resolved['variant'];
        $it['price'] = $resolved['price'];
        $it['original_price'] = $resolved['original_price'];
        unset($it['variants_json']);
    }

    $wst = $pdo->prepare('
        SELECT p.id, p.name, p.price, p.original_price, p.image_url, p.brand, p.is_own_brand, p.stock
        FROM wishlists w
        JOIN products p ON p.id = w.product_id
        WHERE w.user_id = ? AND p.is_active = 1
        ORDER BY w.created_at DESC
    ');
    $wst->execute([$userId]);
    $wishlist = $wst->fetchAll();

    json_response([
        'ok' => true,
        'items' => $items,
        'wishlist' => $wishlist,
        'wishlist_ids' => array_map(fn($w) => (int)$w['id'], $wishlist),
    ]);
}

if ($method !== 'POST') {
    json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

if ($action === 'add') {
    $productId = (int)($input['product_id'] ?? 0);
    $qty = max(1, min(99, (int)($input['quantity'] ?? 1)));
    $variant = substr(trim((string)($input['variant'] ?? '')), 0, 80);

    $pStmt = $pdo->prepare('SELECT id, stock, name FROM products WHERE id = ? AND is_active = 1 LIMIT 1');
    $pStmt->execute([$productId]);
    $prod = $pStmt->fetch();
    if (!$prod) {
        json_response(['ok' => false, 'error' => 'Product not found.'], 404);
    }
    if ((int)$prod['stock'] <= 0) {
        json_response(['ok' => false, 'error' => 'Sorry, this product is currently out of stock.'], 400);
    }

    $stmt = $pdo->prepare('
        INSERT INTO cart_items (user_id, product_id, variant, quantity)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE quantity = LEAST(?, quantity + VALUES(quantity))
    ');
    $stmt->execute([$userId, $productId, $variant, min($qty, (int)$prod['stock']), (int)$prod['stock']]);

    json_response(['ok' => true, 'message' => $prod['name'] . ' added to cart.']);
}

if ($action === 'update') {
    $cartId = (int)($input['cart_id'] ?? 0);
    $productId = (int)($input['product_id'] ?? 0);
    $variant = substr(trim((string)($input['variant'] ?? '')), 0, 80);
    $qty = (int)($input['quantity'] ?? 1);

    if ($qty <= 0) {
        if ($cartId > 0) {
            $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?')->execute([$cartId, $userId]);
        } elseif ($productId > 0) {
            $pdo->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ? AND variant = ?')->execute([$userId, $productId, $variant]);
        }
        json_response(['ok' => true, 'message' => 'Item removed from cart.']);
    }

    if ($cartId > 0) {
        $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?')->execute([min(99, $qty), $cartId, $userId]);
    } elseif ($productId > 0) {
        $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ? AND variant = ?')->execute([min(99, $qty), $userId, $productId, $variant]);
    }
    json_response(['ok' => true, 'message' => 'Cart updated.']);
}

if ($action === 'remove') {
    $cartId = (int)($input['cart_id'] ?? 0);
    $productId = (int)($input['product_id'] ?? 0);
    $variant = substr(trim((string)($input['variant'] ?? '')), 0, 80);
    if ($cartId > 0) {
        $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?')->execute([$cartId, $userId]);
    } else {
        $pdo->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ? AND variant = ?')->execute([$userId, $productId, $variant]);
    }
    json_response(['ok' => true, 'message' => 'Item removed from cart.']);
}

if ($action === 'clear') {
    $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$userId]);
    json_response(['ok' => true, 'message' => 'Cart cleared.']);
}

if ($action === 'toggle_wishlist') {
    $productId = (int)($input['product_id'] ?? 0);
    if ($productId <= 0) {
        json_response(['ok' => false, 'error' => 'Invalid product ID.'], 400);
    }
    $chk = $pdo->prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?');
    $chk->execute([$userId, $productId]);
    $exists = $chk->fetch();
    if ($exists) {
        $pdo->prepare('DELETE FROM wishlists WHERE id = ?')->execute([(int)$exists['id']]);
        $inWishlist = false;
    } else {
        $pdo->prepare('INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)')->execute([$userId, $productId]);
        $inWishlist = true;
    }
    json_response(['ok' => true, 'in_wishlist' => $inWishlist]);
}

json_response(['ok' => false, 'error' => 'Invalid cart action.'], 400);
