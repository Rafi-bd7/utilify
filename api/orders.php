<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = get_pdo();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$input = get_json_input();
$action = $action ?: ($input['action'] ?? '');

$user = require_auth($pdo);
$userId = (int)$user['id'];
$role = $user['role'];

if ($method === 'GET') {
    $orderId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

    if ($orderId > 0) {
        $stmt = $pdo->prepare('
            SELECT o.*,
                   cu.full_name AS account_customer_name, cu.email AS customer_email, cu.profile_image AS customer_photo,
                   dm.full_name AS delivery_man_name, dm.phone AS delivery_man_phone,
                   dm.profile_image AS delivery_man_photo, dm.rider_badge_id AS delivery_badge_id,
                   dm.license_status AS delivery_license_status,
                   dm.vehicle_type AS delivery_vehicle, dm.availability_status AS delivery_availability
            FROM orders o
            JOIN users cu ON cu.id = o.customer_id
            LEFT JOIN users dm ON dm.id = o.delivery_man_id
            WHERE o.id = ? LIMIT 1
        ');
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        if (!$order) {
            json_response(['ok' => false, 'error' => 'Order not found.'], 404);
        }

        // Access control: admin OR order's customer OR assigned delivery man
        if ($role === 'customer' && (int)$order['customer_id'] !== $userId) {
            json_response(['ok' => false, 'error' => 'Unauthorized order access.'], 403);
        }
        if ($role === 'delivery' && (int)$order['delivery_man_id'] !== $userId) {
            json_response(['ok' => false, 'error' => 'This order is not assigned to you.'], 403);
        }

        // Security: Delivery man must NOT see the customer's OTP before customer shares it!
        if ($role === 'delivery' && $order['status'] !== 'delivered') {
            $order['delivery_otp_masked'] = '****';
            unset($order['delivery_otp']);
        }

        $itemsStmt = $pdo->prepare('
            SELECT oi.*, p.image_url, p.sku
            FROM order_items oi
            LEFT JOIN products p ON p.id = oi.product_id
            WHERE oi.order_id = ?
        ');
        $itemsStmt->execute([$orderId]);
        $items = $itemsStmt->fetchAll();

        $tlStmt = $pdo->prepare('SELECT * FROM order_timeline WHERE order_id = ? ORDER BY created_at ASC, id ASC');
        $tlStmt->execute([$orderId]);
        $timeline = $tlStmt->fetchAll();

        $msgStmt = $pdo->prepare('
            SELECT m.*, u.full_name AS sender_name, u.avatar_color
            FROM order_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.order_id = ?
            ORDER BY m.created_at ASC, m.id ASC
        ');
        $msgStmt->execute([$orderId]);
        $messages = $msgStmt->fetchAll();

        json_response([
            'ok' => true,
            'order' => $order,
            'items' => $items,
            'timeline' => $timeline,
            'messages' => $messages,
        ]);
    }

    // Role-based Order Listing
    $statusFilter = trim((string)($_GET['status'] ?? ''));
    $where = ['1=1'];
    $params = [];

    if ($role === 'customer') {
        $where[] = 'o.customer_id = ?';
        $params[] = $userId;
    } elseif ($role === 'delivery') {
        $where[] = 'o.delivery_man_id = ?';
        $params[] = $userId;
    }

    if ($statusFilter !== '' && $statusFilter !== 'all') {
        $where[] = 'o.status = ?';
        $params[] = $statusFilter;
    }

    $sql = '
        SELECT o.*,
               cu.email AS customer_email, cu.profile_image AS customer_photo,
               dm.full_name AS delivery_man_name, dm.phone AS delivery_man_phone, dm.vehicle_type AS delivery_vehicle,
               dm.profile_image AS delivery_man_photo, dm.rider_badge_id AS delivery_badge_id, dm.license_status AS delivery_license_status,
               (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
               (SELECT COUNT(*) FROM order_messages om WHERE om.order_id = o.id) AS message_count
        FROM orders o
        JOIN users cu ON cu.id = o.customer_id
        LEFT JOIN users dm ON dm.id = o.delivery_man_id
        WHERE ' . implode(' AND ', $where) . '
        ORDER BY o.created_at DESC, o.id DESC
    ';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $orders = $stmt->fetchAll();

    // Fetch summary items per order for quick display
    $itemStmt = $pdo->prepare('SELECT order_id, product_name, variant, quantity, line_total FROM order_items WHERE order_id = ?');
    foreach ($orders as &$ord) {
        if ($role === 'delivery' && $ord['status'] !== 'delivered') {
            unset($ord['delivery_otp']);
        }
        $itemStmt->execute([(int)$ord['id']]);
        $ord['items'] = $itemStmt->fetchAll();
    }

    $extra = [];
    if ($role === 'admin') {
        $extra['riders'] = $pdo->query("
            SELECT u.id, u.full_name, u.email, u.phone, u.profile_image, u.vehicle_type, u.nid_or_dl_number,
                   u.rider_badge_id, u.license_status, u.license_issued_at, u.license_expires_at,
                   u.availability_status, u.is_active, u.last_login_at, u.login_count, u.created_at,
                   (SELECT COUNT(*) FROM orders o WHERE o.delivery_man_id = u.id AND o.status IN ('assigned','picked_up','out_for_delivery')) AS active_orders,
                   (SELECT COUNT(*) FROM orders o WHERE o.delivery_man_id = u.id AND o.status = 'delivered') AS completed_orders,
                   (SELECT COALESCE(SUM(o.cod_collected_amount), 0) FROM orders o WHERE o.delivery_man_id = u.id AND o.payment_status = 'cod_collected') AS cod_in_hand
            FROM users u
            WHERE u.role = 'delivery'
            ORDER BY u.id DESC
        ")->fetchAll();
    } elseif ($role === 'delivery') {
        $stats = $pdo->prepare("
            SELECT
                SUM(status IN ('assigned','picked_up','out_for_delivery')) AS active_count,
                SUM(status = 'out_for_delivery') AS on_route_count,
                SUM(status = 'delivered') AS delivered_count,
                COALESCE(SUM(CASE WHEN payment_status = 'cod_collected' THEN cod_collected_amount ELSE 0 END), 0) AS cod_in_hand,
                COALESCE(SUM(CASE WHEN status = 'delivered' THEN rider_commission ELSE 0 END), 0) AS total_earnings
            FROM orders
            WHERE delivery_man_id = ?
        ");
        $stats->execute([$userId]);
        $extra['rider_stats'] = $stats->fetch();
    }

    json_response(array_merge(['ok' => true, 'orders' => $orders], $extra));
}

if ($method !== 'POST') {
    json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
}

// 1. Place Order (Customer or Logged-in user checking out)
if ($action === 'place_order') {
    $customerName = trim((string)($input['customer_name'] ?? $user['full_name']));
    $customerPhone = trim((string)($input['customer_phone'] ?? $user['phone']));
    $city = trim((string)($input['delivery_city'] ?? $user['city'] ?? 'Dhaka')) ?: 'Dhaka';
    $address = trim((string)($input['delivery_address'] ?? $user['address'] ?? ''));
    $notes = trim((string)($input['order_notes'] ?? ''));
    $paymentMethod = trim((string)($input['payment_method'] ?? 'COD'));
    $couponCode = strtoupper(trim((string)($input['coupon_code'] ?? '')));
    $directItems = $input['items'] ?? null;

    if (!in_array($paymentMethod, ['COD', 'bKash', 'Nagad', 'Card'], true)) {
        $paymentMethod = 'COD';
    }
    if ($customerName === '' || $customerPhone === '' || $address === '') {
        json_response(['ok' => false, 'error' => 'Customer name, phone, and full delivery address are required.'], 400);
    }

    $pdo->beginTransaction();
    try {
        // Load cart items either from payload (Buy Now / synced) or DB cart
        $itemsToOrder = [];
        if (is_array($directItems) && count($directItems) > 0) {
            foreach ($directItems as $di) {
                $pid = (int)($di['product_id'] ?? 0);
                $qty = max(1, min(99, (int)($di['quantity'] ?? 1)));
                $var = trim((string)($di['variant'] ?? ''));
                if ($pid > 0) {
                    $itemsToOrder[] = ['product_id' => $pid, 'quantity' => $qty, 'variant' => $var];
                }
            }
        } else {
            $cStmt = $pdo->prepare('SELECT product_id, variant, quantity FROM cart_items WHERE user_id = ?');
            $cStmt->execute([$userId]);
            $itemsToOrder = $cStmt->fetchAll();
        }

        if (empty($itemsToOrder)) {
            throw new RuntimeException('Your cart is empty.');
        }

        $subtotal = 0.0;
        $validatedLines = [];
        $prodCheck = $pdo->prepare('SELECT id, name, price, original_price, variants_json, stock FROM products WHERE id = ? AND is_active = 1 FOR UPDATE');

        foreach ($itemsToOrder as $line) {
            $prodCheck->execute([(int)$line['product_id']]);
            $prod = $prodCheck->fetch();
            if (!$prod) {
                throw new RuntimeException('One of the selected products is unavailable.');
            }
            $qty = (int)$line['quantity'];
            if ((int)$prod['stock'] < $qty) {
                throw new RuntimeException("Insufficient stock for {$prod['name']} (Available: {$prod['stock']}).");
            }
            $resolved = resolve_product_variant_price($prod, (string)($line['variant'] ?? ''));
            $unitPrice = (float)$resolved['price'];
            $lineTotal = round($unitPrice * $qty, 2);
            $subtotal += $lineTotal;
            $validatedLines[] = [
                'product_id' => (int)$prod['id'],
                'product_name' => $prod['name'],
                'variant' => $resolved['variant'],
                'unit_price' => $unitPrice,
                'quantity' => $qty,
                'line_total' => $lineTotal,
            ];
        }

        $discount = 0.0;
        $appliedCoupon = null;
        if ($couponCode !== '') {
            $cpStmt = $pdo->prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1 LIMIT 1');
            $cpStmt->execute([$couponCode]);
            $cp = $cpStmt->fetch();
            if ($cp && (!$cp['expires_at'] || $cp['expires_at'] >= date('Y-m-d')) && $subtotal >= (float)$cp['min_order_amount']) {
                $appliedCoupon = $couponCode;
                $discount = $cp['discount_type'] === 'percent'
                    ? round($subtotal * ((float)$cp['discount_value'] / 100), 2)
                    : min($subtotal, (float)$cp['discount_value']);
            }
        }

        $deliveryFee = calc_delivery_fee($city, $subtotal);
        $totalAmount = max(0, round($subtotal - $discount + $deliveryFee, 2));
        $paymentStatus = $paymentMethod === 'COD' ? 'unpaid' : 'paid';
        $otp = str_pad((string)random_int(1000, 9999), 4, '0', STR_PAD_LEFT);
        $orderCode = 'UM-' . date('Y') . '-' . random_int(1000, 9999);

        $insOrder = $pdo->prepare('
            INSERT INTO orders (
                order_code, customer_id, customer_name, customer_phone, delivery_city, delivery_address,
                order_notes, subtotal, delivery_fee, discount_amount, coupon_code, total_amount,
                payment_method, payment_status, status, delivery_otp, rider_commission
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $insOrder->execute([
            $orderCode, $userId, $customerName, $customerPhone, $city, $address,
            $notes, $subtotal, $deliveryFee, $discount, $appliedCoupon, $totalAmount,
            $paymentMethod, $paymentStatus, 'pending', $otp, stripos($city, 'dhaka') !== false ? 60.00 : 100.00
        ]);
        $newOrderId = (int)$pdo->lastInsertId();

        $insItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $updStock = $pdo->prepare('UPDATE products SET stock = stock - ?, sales_count = sales_count + ? WHERE id = ?');
        foreach ($validatedLines as $vl) {
            $insItem->execute([$newOrderId, $vl['product_id'], $vl['product_name'], $vl['variant'], $vl['unit_price'], $vl['quantity'], $vl['line_total']]);
            $updStock->execute([$vl['quantity'], $vl['quantity'], $vl['product_id']]);
        }

        // Clear DB cart unless direct Buy Now
        if (empty($input['buy_now'])) {
            $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$userId]);
        }

        add_timeline($pdo, $newOrderId, 'pending', $customerName, 'customer', "Order $orderCode placed via $paymentMethod (BDT " . number_format($totalAmount, 0) . ').');
        $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
            ->execute([$newOrderId, $userId, 'customer', "Order $orderCode placed! Delivery to $address ($city)." . ($notes ? " Note: $notes" : '')]);

        create_notification($pdo, $userId, $newOrderId, "Order $orderCode Confirmed", "We received your order of BDT " . number_format($totalAmount, 0) . ". Admin will assign a rider shortly.", 'order');
        notify_admins($pdo, $newOrderId, "New Order $orderCode", "$customerName ($city) placed an order of BDT " . number_format($totalAmount, 0) . ".", 'order');

        $pdo->commit();
        json_response([
            'ok' => true,
            'message' => "Order $orderCode placed successfully!",
            'order_id' => $newOrderId,
            'order_code' => $orderCode,
            'delivery_otp' => $otp,
        ], 201);
    } catch (Throwable $e) {
        $pdo->rollBack();
        json_response(['ok' => false, 'error' => $e->getMessage()], 400);
    }
}

// 2. Admin Order Control & Delivery Man Assignment (Connects Admin <-> Customer <-> Delivery Man)
if ($action === 'admin_update') {
    if ($role !== 'admin') {
        json_response(['ok' => false, 'error' => 'Admin access required.'], 403);
    }
    $orderId = (int)($input['order_id'] ?? 0);
    $newStatus = trim((string)($input['status'] ?? ''));
    $deliveryManId = isset($input['delivery_man_id']) && $input['delivery_man_id'] !== '' ? (int)$input['delivery_man_id'] : null;
    $note = trim((string)($input['note'] ?? ''));

    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
    $stmt->execute([$orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        json_response(['ok' => false, 'error' => 'Order not found.'], 404);
    }

    $allowed = ['pending', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled'];
    if ($newStatus !== '' && !in_array($newStatus, $allowed, true)) {
        json_response(['ok' => false, 'error' => 'Invalid order status.'], 400);
    }

    if ($deliveryManId) {
        $rStmt = $pdo->prepare("SELECT id, full_name, phone, vehicle_type, license_status, rider_badge_id FROM users WHERE id = ? AND role = 'delivery' AND is_active = 1 LIMIT 1");
        $rStmt->execute([$deliveryManId]);
        $rider = $rStmt->fetch();
        if (!$rider) {
            json_response(['ok' => false, 'error' => 'Selected delivery man not found or inactive.'], 404);
        }
        if ($rider['license_status'] !== 'verified') {
            json_response(['ok' => false, 'error' => "Cannot assign {$rider['full_name']}: their Company Delivery License is currently '{$rider['license_status']}'. Verify their license in Delivery Riders first."], 400);
        }
        $targetStatus = ($newStatus && $newStatus !== 'pending' && $newStatus !== 'confirmed' && $newStatus !== 'packed') ? $newStatus : 'assigned';

        $pdo->prepare('UPDATE orders SET delivery_man_id = ?, status = ?, assigned_at = COALESCE(assigned_at, NOW()) WHERE id = ?')
            ->execute([$deliveryManId, $targetStatus, $orderId]);

        $timelineNote = $note ?: "Assigned to {$rider['full_name']} ({$rider['phone']}, {$rider['vehicle_type']}).";
        add_timeline($pdo, $orderId, $targetStatus, $user['full_name'], 'admin', $timelineNote);

        $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $userId, 'admin', "Dispatched! Delivery Rider {$rider['full_name']} ({$rider['phone']}) has been assigned to your order."]);

        create_notification($pdo, (int)$order['customer_id'], $orderId, "Rider Assigned for {$order['order_code']}", "{$rider['full_name']} ({$rider['phone']}) will deliver your order.", 'dispatch');
        create_notification($pdo, $deliveryManId, $orderId, "New Delivery Assigned: {$order['order_code']}", "Pick up & deliver to {$order['customer_name']} ({$order['delivery_address']}).", 'dispatch');

        json_response(['ok' => true, 'message' => "Order assigned to {$rider['full_name']} and notifications sent to both Customer & Rider!"]);
    }

    if ($newStatus !== '') {
        if ($newStatus === 'cancelled' && $order['status'] !== 'cancelled') {
            $items = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
            $items->execute([$orderId]);
            $rest = $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
            foreach ($items->fetchAll() as $it) {
                $rest->execute([(int)$it['quantity'], (int)$it['product_id']]);
            }
        }
        $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$newStatus, $orderId]);
        $label = ucwords(str_replace('_', ' ', $newStatus));
        add_timeline($pdo, $orderId, $newStatus, $user['full_name'], 'admin', $note ?: "Admin updated order status to $label.");
        create_notification($pdo, (int)$order['customer_id'], $orderId, "Order {$order['order_code']}: $label", $note ?: "Your order status is now $label.", 'order');
        if ($order['delivery_man_id']) {
            create_notification($pdo, (int)$order['delivery_man_id'], $orderId, "Order {$order['order_code']}: $label", $note ?: "Admin updated order to $label.", 'dispatch');
        }
        json_response(['ok' => true, 'message' => "Order status updated to $label."]);
    }

    json_response(['ok' => false, 'error' => 'Nothing to update.'], 400);
}

// 3. Admin settles COD cash collected by rider
if ($action === 'admin_settle_cod') {
    if ($role !== 'admin') {
        json_response(['ok' => false, 'error' => 'Admin access required.'], 403);
    }
    $orderId = (int)($input['order_id'] ?? 0);
    $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = ? AND payment_status = 'cod_collected' LIMIT 1");
    $stmt->execute([$orderId]);
    $ord = $stmt->fetch();
    if (!$ord) {
        json_response(['ok' => false, 'error' => 'Order is not pending COD settlement.'], 400);
    }
    $pdo->prepare("UPDATE orders SET payment_status = 'settled' WHERE id = ?")->execute([$orderId]);
    add_timeline($pdo, $orderId, 'settled', $user['full_name'], 'admin', 'COD cash BDT ' . number_format((float)$ord['cod_collected_amount'], 0) . ' settled with Utilify accounts.');
    if ($ord['delivery_man_id']) {
        create_notification($pdo, (int)$ord['delivery_man_id'], $orderId, "COD Settled: {$ord['order_code']}", 'Admin verified COD cash deposit of BDT ' . number_format((float)$ord['cod_collected_amount'], 0), 'delivery');
    }
    json_response(['ok' => true, 'message' => 'COD cash marked as settled.']);
}

// 4. Delivery Man Lifecycle Updates (Picked Up -> Out for Delivery -> OTP Verified Delivered)
if ($action === 'delivery_update') {
    if ($role !== 'delivery') {
        json_response(['ok' => false, 'error' => 'Delivery rider access required.'], 403);
    }
    $orderId = (int)($input['order_id'] ?? 0);
    $step = trim((string)($input['step'] ?? ''));
    $note = trim((string)($input['note'] ?? ''));
    $otp = trim((string)($input['otp'] ?? ''));

    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND delivery_man_id = ? LIMIT 1');
    $stmt->execute([$orderId, $userId]);
    $order = $stmt->fetch();
    if (!$order) {
        json_response(['ok' => false, 'error' => 'Order not found or not assigned to you.'], 404);
    }

    if ($step === 'picked_up') {
        $pdo->prepare("UPDATE orders SET status = 'picked_up', picked_up_at = NOW() WHERE id = ?")->execute([$orderId]);
        $pdo->prepare("UPDATE users SET availability_status = 'busy' WHERE id = ?")->execute([$userId]);
        add_timeline($pdo, $orderId, 'picked_up', $user['full_name'], 'delivery', $note ?: 'Parcel picked up from Utilify hub.');
        create_notification($pdo, (int)$order['customer_id'], $orderId, "Parcel Picked Up: {$order['order_code']}", "{$user['full_name']} collected your parcel and is preparing dispatch.", 'delivery');
        notify_admins($pdo, $orderId, "Rider Picked Up {$order['order_code']}", "{$user['full_name']} picked up order {$order['order_code']}.", 'delivery');
        json_response(['ok' => true, 'message' => 'Order marked as Picked Up!']);
    }

    if ($step === 'out_for_delivery') {
        $pdo->prepare("UPDATE orders SET status = 'out_for_delivery', out_for_delivery_at = NOW() WHERE id = ?")->execute([$orderId]);
        $pdo->prepare("UPDATE users SET availability_status = 'busy' WHERE id = ?")->execute([$userId]);
        add_timeline($pdo, $orderId, 'out_for_delivery', $user['full_name'], 'delivery', $note ?: 'Rider is out for delivery to customer location.');
        $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $userId, 'delivery', $note ?: "I'm on my way to {$order['delivery_address']}! Please share your 4-digit delivery OTP when I arrive."]);
        create_notification($pdo, (int)$order['customer_id'], $orderId, "Out for Delivery! OTP: {$order['delivery_otp']}", "{$user['full_name']} ({$user['phone']}) is on the way with {$order['order_code']}. Share OTP {$order['delivery_otp']} at handoff.", 'delivery');
        notify_admins($pdo, $orderId, "Out for Delivery: {$order['order_code']}", "{$user['full_name']} started delivery to {$order['customer_name']}.", 'delivery');
        json_response(['ok' => true, 'message' => 'Customer notified with Delivery OTP & live status!']);
    }

    if ($step === 'delivered') {
        if ($otp === '' || $otp !== (string)$order['delivery_otp']) {
            json_response(['ok' => false, 'error' => 'Invalid 4-digit Delivery OTP. Ask the customer for their order verification OTP.'], 400);
        }
        $isCod = $order['payment_method'] === 'COD';
        $payStatus = $isCod ? 'cod_collected' : 'paid';
        $codAmount = $isCod ? (float)$order['total_amount'] : 0.0;

        $pdo->prepare("UPDATE orders SET status = 'delivered', payment_status = ?, cod_collected_amount = ?, delivered_at = NOW() WHERE id = ?")
            ->execute([$payStatus, $codAmount, $orderId]);
        $pdo->prepare("UPDATE users SET availability_status = 'available' WHERE id = ?")->execute([$userId]);

        $msg = $isCod ? "Delivered with OTP verification. COD BDT " . number_format($codAmount, 0) . " collected." : "Delivered with OTP verification (Pre-paid).";
        add_timeline($pdo, $orderId, 'delivered', $user['full_name'], 'delivery', $note ?: $msg);
        $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $userId, 'delivery', "Order delivered & verified with OTP! Thank you for shopping with Utilify."]);

        create_notification($pdo, (int)$order['customer_id'], $orderId, "Delivered: {$order['order_code']}", "Your order was delivered by {$user['full_name']}. Thank you for shopping with Utilify!", 'delivery');
        notify_admins($pdo, $orderId, "Delivered: {$order['order_code']}", "{$user['full_name']} completed {$order['order_code']}. " . ($isCod ? "COD Collected: BDT " . number_format($codAmount, 0) : "Pre-paid"), 'delivery');
        json_response(['ok' => true, 'message' => 'Delivery completed and verified!']);
    }

    if ($step === 'issue') {
        if ($note === '') {
            json_response(['ok' => false, 'error' => 'Please enter a brief note describing the delivery issue.'], 400);
        }
        add_timeline($pdo, $orderId, $order['status'], $user['full_name'], 'delivery', "Delivery Note: $note");
        $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
            ->execute([$orderId, $userId, 'delivery', "Delivery Update: $note"]);
        create_notification($pdo, (int)$order['customer_id'], $orderId, "Rider Update: {$order['order_code']}", $note, 'chat');
        notify_admins($pdo, $orderId, "Rider Issue on {$order['order_code']}", "{$user['full_name']}: $note", 'support');
        json_response(['ok' => true, 'message' => 'Issue reported to Admin & Customer.']);
    }

    json_response(['ok' => false, 'error' => 'Invalid delivery step.'], 400);
}

// 5. Customer Cancel Order (only while pending or confirmed)
if ($action === 'customer_cancel') {
    if ($role !== 'customer') {
        json_response(['ok' => false, 'error' => 'Customer access required.'], 403);
    }
    $orderId = (int)($input['order_id'] ?? 0);
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ? LIMIT 1');
    $stmt->execute([$orderId, $userId]);
    $order = $stmt->fetch();
    if (!$order) {
        json_response(['ok' => false, 'error' => 'Order not found.'], 404);
    }
    if (!in_array($order['status'], ['pending', 'confirmed'], true)) {
        json_response(['ok' => false, 'error' => 'Order is already packed/assigned and cannot be cancelled online. Call ' . SUPPORT_PHONE_DISPLAY], 400);
    }

    $pdo->prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?")->execute([$orderId]);
    $items = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
    $items->execute([$orderId]);
    $rest = $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    foreach ($items->fetchAll() as $it) {
        $rest->execute([(int)$it['quantity'], (int)$it['product_id']]);
    }
    add_timeline($pdo, $orderId, 'cancelled', $user['full_name'], 'customer', 'Order cancelled by customer.');
    notify_admins($pdo, $orderId, "Order Cancelled: {$order['order_code']}", "{$user['full_name']} cancelled order {$order['order_code']}.", 'order');
    json_response(['ok' => true, 'message' => 'Order cancelled and stock restored.']);
}

// 6. 3-Way Order Chat (Connects Admin, Customer & Assigned Delivery Man)
if ($action === 'send_message') {
    $orderId = (int)($input['order_id'] ?? 0);
    $message = trim((string)($input['message'] ?? ''));
    if ($orderId <= 0 || $message === '') {
        json_response(['ok' => false, 'error' => 'Order ID and message text are required.'], 400);
    }

    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
    $stmt->execute([$orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        json_response(['ok' => false, 'error' => 'Order not found.'], 404);
    }

    if ($role === 'customer' && (int)$order['customer_id'] !== $userId) {
        json_response(['ok' => false, 'error' => 'Unauthorized.'], 403);
    }
    if ($role === 'delivery' && (int)$order['delivery_man_id'] !== $userId) {
        json_response(['ok' => false, 'error' => 'Unauthorized.'], 403);
    }

    $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')
        ->execute([$orderId, $userId, $role, $message]);

    $shortMsg = mb_substr($message, 0, 120);
    $senderLabel = ucfirst($role) . ' (' . $user['full_name'] . ')';

    // Notify the other two connected roles
    if ($role !== 'customer') {
        create_notification($pdo, (int)$order['customer_id'], $orderId, "Message on {$order['order_code']}", "$senderLabel: $shortMsg", 'chat');
    }
    if ($role !== 'delivery' && $order['delivery_man_id']) {
        create_notification($pdo, (int)$order['delivery_man_id'], $orderId, "Message on {$order['order_code']}", "$senderLabel: $shortMsg", 'chat');
    }
    if ($role !== 'admin') {
        notify_admins($pdo, $orderId, "Message on {$order['order_code']}", "$senderLabel: $shortMsg", 'chat');
    }

    json_response(['ok' => true, 'message' => 'Message sent to connected order thread.']);
}

json_response(['ok' => false, 'error' => 'Invalid orders action.'], 400);
