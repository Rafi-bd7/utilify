<?php
/**
 * Database Schema Installer & Comprehensive Seeder for UtilityMart
 * Can be run via CLI: php api/seed.php
 * Or via browser: http://localhost/utilitymart/api/seed.php?run=1
 */
declare(strict_types=1);

$isCli = PHP_SAPI === 'cli';
if (!$isCli && ($_GET['run'] ?? '') !== '1') {
    header('Content-Type: application/json');
    echo json_encode(['ok' => false, 'message' => 'Pass ?run=1 or execute via CLI.']);
    exit;
}

$host = '127.0.0.1';
$user = 'root';
$pass = '';

try {
    $rootPdo = new PDO("mysql:host=$host;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);

    $sqlFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . 'utilitymart_db.sql';
    if (!file_exists($sqlFile)) {
        throw new RuntimeException("SQL file not found: $sqlFile");
    }

    $sql = file_get_contents($sqlFile);
    $rootPdo->exec($sql);

    $pdo = new PDO("mysql:host=$host;dbname=utilitymart_db;charset=utf8mb4", $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    // Safe additive schema upgrade for existing databases (never drops tables or deletes data)
    $cols = $pdo->query("SHOW COLUMNS FROM users")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('last_login_at', $cols, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN last_login_at DATETIME NULL AFTER is_active");
    }
    if (!in_array('login_count', $cols, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN login_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER last_login_at");
    }

    // 1. Seed Specific Admin, Customers & Verified Company Delivery Riders
    $users = [
        [
            'full_name' => 'Utilify Admin',
            'email' => 'admin@utilify.shop',
            'phone' => '01940538340',
            'password' => 'Admin@123',
            'role' => 'admin',
            'city' => 'Dhaka',
            'address' => 'Utilify Office, Dhaka 1212',
            'profile_image' => 'assets/img/avatars/admin-default.jpg',
            'vehicle_type' => null,
            'nid_or_dl_number' => null,
            'rider_badge_id' => null,
            'license_status' => 'none',
            'license_issued_at' => null,
            'license_expires_at' => null,
            'availability_status' => 'available',
            'avatar_color' => '#0d2235',
        ],
        [
            'full_name' => 'Ariful Islam',
            'email' => 'customer@utilify.shop',
            'phone' => '+880 1711-223344',
            'password' => 'Customer@123',
            'role' => 'customer',
            'city' => 'Dhaka',
            'address' => 'House 24, Road 7, Dhanmondi, Dhaka 1205',
            'profile_image' => 'assets/img/avatars/customer-1.jpg',
            'vehicle_type' => null,
            'nid_or_dl_number' => null,
            'rider_badge_id' => null,
            'license_status' => 'none',
            'license_issued_at' => null,
            'license_expires_at' => null,
            'availability_status' => 'available',
            'avatar_color' => '#c85012',
        ],
        [
            'full_name' => 'Nusrat Jahan',
            'email' => 'nusrat@utilify.shop',
            'phone' => '+880 1819-445566',
            'password' => 'Customer@123',
            'role' => 'customer',
            'city' => 'Dhaka',
            'address' => 'Flat 4B, Block C, Bashundhara R/A, Dhaka 1229',
            'profile_image' => 'assets/img/avatars/customer-2.jpg',
            'vehicle_type' => null,
            'nid_or_dl_number' => null,
            'rider_badge_id' => null,
            'license_status' => 'none',
            'license_issued_at' => null,
            'license_expires_at' => null,
            'availability_status' => 'available',
            'avatar_color' => '#0d9488',
        ],
        [
            'full_name' => 'Kamrul Hasan',
            'email' => 'rider1@utilify.shop',
            'phone' => '+880 1612-778899',
            'password' => 'Rider@123',
            'role' => 'delivery',
            'city' => 'Dhaka',
            'address' => 'Mirpur 10 Hub, Dhaka',
            'profile_image' => 'assets/img/avatars/rider-1.jpg',
            'vehicle_type' => 'Motorbike (DH-LA-4412)',
            'nid_or_dl_number' => 'NID-199645281901',
            'rider_badge_id' => 'UTL-RDR-2026-0004',
            'license_status' => 'verified',
            'license_issued_at' => date('Y-m-d H:i:s'),
            'license_expires_at' => '2028-12-31',
            'availability_status' => 'available',
            'avatar_color' => '#1d4ed8',
        ],
        [
            'full_name' => 'Shakib Mia',
            'email' => 'rider2@utilify.shop',
            'phone' => '+880 1913-889900',
            'password' => 'Rider@123',
            'role' => 'delivery',
            'city' => 'Dhaka',
            'address' => 'Uttara Sector 7 Hub, Dhaka',
            'profile_image' => 'assets/img/avatars/rider-2.jpg',
            'vehicle_type' => 'Delivery Van (DH-METRO-8821)',
            'nid_or_dl_number' => 'DL-DHAKA-88341209',
            'rider_badge_id' => 'UTL-RDR-2026-0005',
            'license_status' => 'verified',
            'license_issued_at' => date('Y-m-d H:i:s'),
            'license_expires_at' => '2028-12-31',
            'availability_status' => 'available',
            'avatar_color' => '#7c3aed',
        ],
    ];

    $userStmt = $pdo->prepare('INSERT IGNORE INTO users (full_name, email, phone, password_hash, role, city, address, profile_image, vehicle_type, nid_or_dl_number, rider_badge_id, license_status, license_issued_at, license_expires_at, availability_status, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    foreach ($users as $u) {
        $userStmt->execute([
            $u['full_name'],
            $u['email'],
            $u['phone'],
            password_hash($u['password'], PASSWORD_BCRYPT),
            $u['role'],
            $u['city'],
            $u['address'],
            $u['profile_image'],
            $u['vehicle_type'],
            $u['nid_or_dl_number'],
            $u['rider_badge_id'],
            $u['license_status'],
            $u['license_issued_at'],
            $u['license_expires_at'],
            $u['availability_status'],
            $u['avatar_color'],
        ]);
    }

    // 2. Seed Categories (12 Shop-by-Category Grid + 4 Additional Top Pill Categories)
    $categories = [
        ['Ladder', 'ladder', 'ladder', 'Business & Industrial', 1, 1],
        ['Car Care', 'car-care', 'car-care', 'Vehicles & Parts', 2, 1],
        ['Gardening Products', 'gardening-products', 'gardening', 'Garden & Outdoor', 3, 1],
        ['Insect and Pest Control', 'insect-and-pest-control', 'pest-control', 'Garden & Outdoor', 4, 1],
        ['Animals & Pet Supplies', 'animals-pet-supplies', 'pet-supplies', 'Animals & pet Supplies', 5, 1],
        ['Household Supplies', 'household-supplies', 'household', 'Business & Industrial', 6, 1],
        ['Electric Items', 'electric-items', 'electric', 'Tools', 7, 1],
        ['Glue and Adhesives', 'glue-and-adhesives', 'glue', 'Tools', 8, 1],
        ['All-Purpose Cleaners', 'all-purpose-cleaners', 'cleaners', 'Health & Beauty', 9, 1],
        ['Locks & Keys', 'locks-keys', 'locks', 'Business & Industrial', 10, 1],
        ['Hand Tool Kits', 'hand-tool-kits', 'hand-tools', 'Tools', 11, 1],
        ['Paint Tools', 'paint-tools', 'paint-tools', 'Arts & Entertainment', 12, 1],
        ['Baby & Toddler Care', 'baby-toddler', 'baby', 'Baby & Toddler', 13, 0],
        ['Arts & Craft Tools', 'arts-entertainment', 'arts', 'Arts & Entertainment', 14, 0],
        ['Industrial Safety', 'business-industrial', 'industrial', 'Business & Industrial', 15, 0],
        ['Hygiene & Sanitization', 'health-beauty', 'hygiene', 'Health & Beauty', 16, 0],
    ];

    $catStmt = $pdo->prepare('INSERT IGNORE INTO categories (name, slug, icon_key, nav_group, display_order, show_in_grid) VALUES (?, ?, ?, ?, ?, ?)');
    $catMap = [];
    foreach ($categories as $c) {
        $catStmt->execute($c);
    }
    foreach ($pdo->query('SELECT id, slug FROM categories')->fetchAll() as $row) {
        $catMap[$row['slug']] = (int)$row['id'];
    }

    // 3. Seed default 51 products ONLY if products table is empty (never overwrite Admin edits/additions!)
    $existingProdCount = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    if ($existingProdCount === 0) {
    $products = [
        // --- SCREENSHOT 3 TOP ROW (exact match!) ---
        ['locks-keys', 'Pad Lock Obround', 'pad-lock-obround', 'UM-LCK-001', 'Trading', 0, 532, 620, 48, 'pcs',
         'Heavy-duty brushed stainless steel obround padlock with 4 precision keys.',
         'Built with hardened anti-cut shackle and brass cylinder core. Ideal for main gates, shutters, godowns, and lockers. Includes 4 computer-cut keys.',
         '[{"label":"60mm Standard","price":532,"original_price":620},{"label":"70mm Heavy Duty","price":690,"original_price":790}]', 'view', 'assets/img/products/pad-lock-obround.jpg', null, 1, 0, 1, 4.9, 342],

        ['all-purpose-cleaners', 'Clean Ol', 'clean-ol', 'UM-ZPT-001', 'Zepto', 1, 165, 195, 120, 'bottle',
         'Zepto Clean Ol powerful multi-surface & toilet disinfecting liquid.',
         'Utilify Zepto Own Brand formula engineered for deep stain removal, 99.9% germ protection, and lasting fresh fragrance across tiles, porcelain, and floors.',
         '[{"label":"500 ml","price":165,"original_price":195},{"label":"1 Litre","price":295,"original_price":345},{"label":"5 Litre Can","price":1180,"original_price":1390}]', 'view', 'assets/img/products/clean-ol.jpg', 'OWN BRAND', 1, 0, 1, 4.9, 518],

        ['hand-tool-kits', 'Precision Screwdriver Set', 'precision-screwdriver-set', 'UM-TLS-001', 'Trading', 0, 119, 150, 95, 'set',
         '6-piece magnetic precision screwdriver set in compact hard organizer case.',
         'Chrome-vanadium steel shafts with anti-slip yellow & black ergonomic grip handles. Essential for electronics, watches, eyeglasses, laptops, and appliances.',
         '[{"label":"6-Piece Case","price":119,"original_price":150},{"label":"12-Piece Pro","price":245,"original_price":295}]', 'view', 'assets/img/products/precision-screwdriver-set.jpg', null, 1, 0, 0, 4.8, 410],

        ['hand-tool-kits', 'Axe with Fibre Glass Handle', 'axe-fibre-glass-handle', 'UM-TLS-002', 'Trading', 0, 910, 1050, 32, 'pcs',
         'Drop-forged carbon steel axe with shock-absorbing orange fiberglass grip.',
         'Heat-treated blade edge with anti-slip TPR rubber overmold on unbreakable fiberglass shaft. Built for gardening, camping, and heavy wood splitting.',
         '[{"label":"600g Compact","price":910,"original_price":1050},{"label":"800g Heavy","price":1190,"original_price":1380}]', 'view', 'assets/img/products/axe-fibreglass.jpg', null, 1, 0, 1, 4.9, 189],

        // --- SCREENSHOT 3 SECOND ROW (exact match!) ---
        ['gardening-products', 'Pruning Shear', 'pruning-shear', 'UM-GRD-001', 'Trading', 0, 308, 360, 64, 'pcs',
         'Sharp high-carbon steel bypass pruning secateur with ergonomic lock.',
         'Cleanly trims rose stems, bonsai branches, and garden shrubs up to 20mm thick without crushing plant tissue. Features safety thumb lock and spring return.',
         null, 'direct', 'assets/img/products/pruning-shear.jpg', null, 1, 0, 0, 4.8, 276],

        ['household-supplies', 'Furniture Knob', 'furniture-knob', 'UM-HSD-001', 'Trading', 0, 114, 140, 150, 'pcs',
         'Brushed stainless satin nickel round cabinet & drawer furniture knob.',
         'Solid zinc-stainless alloy mushroom pull knob with mounting screw included. Rust-resistant satin finish upgrades kitchen cabinets, wardrobes, and drawers.',
         null, 'direct', 'assets/img/products/furniture-knob.jpg', null, 1, 0, 0, 4.7, 315],

        ['household-supplies', 'Zinc Alloy Bibb Cock', 'zinc-alloy-bibb-cock', 'UM-HSD-002', 'Trading', 0, 203, 245, 72, 'pcs',
         'Chrome-plated zinc alloy quarter-turn bibb cock water tap with red lever.',
         'Leak-proof brass ceramic disc cartridge with threaded hose nozzle outlet. Ideal for balconies, washing machines, gardens, and utility sinks.',
         null, 'direct', 'assets/img/products/zinc-bibb-cock.jpg', null, 1, 0, 0, 4.8, 260],

        ['gardening-products', 'Water Spray', 'water-spray', 'UM-GRD-002', 'Trading', 0, 322, 380, 80, 'pcs',
         '7-pattern ergonomic garden & car wash trigger water spray nozzle gun.',
         'Rotating head offers jet, mist, shower, cone, flat, center, and full spray modes with rubberized non-slip comfort grip and lock clip.',
         null, 'direct', 'assets/img/products/water-spray.jpg', null, 1, 0, 1, 4.9, 298],

        // --- CAR CARE & HERO CAR/BIKE WASH KIT ITEMS (Screenshot 1!) ---
        ['car-care', 'Car & Bike Wash Kit (6-in-1 Combo)', 'car-bike-wash-kit-combo', 'UM-CAR-001', 'Zepto', 1, 1250, 1590, 40, 'kit',
         'Complete 6-piece kit: Gel Shampoo, Spray Nozzle, Towels, Glass Cleaner, Connector & Wiper.',
         'All-in-one Utilify signature automotive care bundle featured in our campaign. Includes Zepto Gel Shampoo, Brass Spray Nozzle, Microfiber Towels, Glass Cleaner, Quick Connector, and Silicone Glass Wiper.',
         '[{"label":"Standard 6-in-1 Kit (500ml)","price":1250,"original_price":1590},{"label":"Pro Kit + 1L Gel Shampoo","price":1590,"original_price":1950}]', 'view', 'assets/img/products/car-gel-shampoo.jpg', 'OWN BRAND', 1, 1, 1, 5.0, 245],

        ['car-care', 'Car & Bike Gel Shampoo', 'car-bike-gel-shampoo', 'UM-CAR-002', 'Zepto', 1, 350, 410, 90, '500ml',
         'pH-neutral high-foam car & motorbike wash gel shampoo with wax shine.',
         'Rich lubricating suds lift road grime safely without stripping ceramic wax or clear coat. Leaves a deep mirror gloss.',
         null, 'direct', 'assets/img/products/car-gel-shampoo.jpg', 'OWN BRAND', 1, 1, 1, 4.9, 210],

        ['car-care', 'High-Pressure Brass Spray Nozzle', 'high-pressure-spray-nozzle', 'UM-CAR-003', 'Trading', 0, 420, 490, 55, 'pcs',
         'Adjustable solid brass jet spray gun for high-pressure car & bike rinsing.',
         'Heavy metal trigger grip blasts stubborn mud off wheel arches and undercarriages with adjustable fan-to-pinpoint spray.',
         null, 'direct', 'assets/img/products/spray-nozzle.jpg', null, 0, 1, 1, 4.8, 165],

        ['car-care', 'Micro Fiber Towel (Pack of 4)', 'micro-fiber-towel-pack', 'UM-CAR-004', 'Trading', 0, 280, 340, 110, 'pack',
         'Ultra-plush 400 GSM scratch-free microfiber drying & buffing cloths.',
         'Lint-free and super absorbent towels ideal for car paintwork, chrome trim, screens, and home glass polishing.',
         null, 'direct', 'assets/img/products/micro-fiber-towel.jpg', null, 1, 0, 0, 4.9, 320],

        ['car-care', 'Quick Hose Connector', 'quick-hose-connector', 'UM-CAR-005', 'Trading', 0, 140, 175, 130, 'pcs',
         'Universal leak-proof snap hose tap adapter with stainless screw clamp.',
         'Fits standard 1/2" and 3/4" outdoor faucets securely in seconds without dripping.',
         null, 'direct', 'assets/img/products/quick-connector.jpg', null, 0, 1, 0, 4.7, 195],

        ['car-care', 'Silicone Glass Wiper Squeegee', 'glass-wiper-squeegee', 'UM-CAR-006', 'Trading', 0, 220, 260, 85, 'pcs',
         'Streak-free soft silicone windshield & window glass wiper blade.',
         'Ergonomic handle and flexible edge wipe away water droplets from windshields, mirrors, and shower glass in one pass.',
         null, 'direct', 'assets/img/products/glass-wiper.jpg', null, 0, 1, 0, 4.8, 152],

        // --- ALL-PURPOSE CLEANERS (Zepto Own Brand Line) ---
        ['all-purpose-cleaners', 'Zepto Glass Cleaner', 'zepto-glass-cleaner', 'UM-ZPT-002', 'Zepto', 1, 135, 160, 140, '500ml',
         'Ammonia-free sparkling streak-free glass & mirror spray cleaner.',
         'Cuts through fingerprints, haze, and road dust on windows, windshields, glass tables, and display showcases.',
         null, 'direct', 'assets/img/products/glass-cleaner.jpg', 'OWN BRAND', 1, 0, 1, 4.9, 380],

        ['all-purpose-cleaners', 'Zepto Liquid Dish Wash', 'zepto-liquid-dish-wash', 'UM-ZPT-003', 'Zepto', 1, 155, 185, 160, '500ml',
         'Concentrated lime-power grease-cutting liquid dishwashing gel.',
         'Tough on burnt oil and masala stains while remaining gentle on hands. One drop cleans an entire sink of cookware.',
         null, 'direct', 'assets/img/products/dish-wash.jpg', 'OWN BRAND', 1, 0, 0, 4.8, 290],

        ['all-purpose-cleaners', 'Zepto Kitchen Degreaser', 'zepto-kitchen-degreaser', 'UM-ZPT-004', 'Zepto', 1, 180, 215, 95, '500ml',
         'Heavy-duty chimney, stove, and kitchen tile oil-grease remover spray.',
         'Fast-acting alkaline foam dissolves stubborn baked-on cooking oil on gas hobs, exhaust hoods, and countertops.',
         null, 'direct', 'assets/img/products/kitchen-degreaser.jpg', 'OWN BRAND', 0, 1, 1, 4.9, 215],

        ['all-purpose-cleaners', 'Zepto Multi-Surface Cleaner', 'zepto-multi-surface-cleaner', 'UM-ZPT-005', 'Zepto', 1, 145, 175, 115, '500ml',
         'Antibacterial everyday disinfectant spray for desks, appliances, and tiles.',
         'Safe quick-dry formula eliminates odors and surface bacteria across granite, laminate, steel, and painted surfaces.',
         null, 'direct', 'assets/img/products/multi-surface-cleaner.jpg', 'OWN BRAND', 0, 1, 0, 4.8, 198],

        ['all-purpose-cleaners', 'Zepto Marble Cleaner', 'zepto-marble-cleaner', 'UM-ZPT-006', 'Zepto', 1, 500, 580, 65, '1L',
         'pH-balanced stone-safe cleaner & gloss restorer for marble and granite.',
         'Preserves natural marble seal while removing dullness, tea rings, and water marks without acid etching.',
         '[{"label":"1 Litre","price":500,"original_price":580},{"label":"2 Litre","price":920,"original_price":1080}]', 'view', 'assets/img/products/marble-cleaner.jpg', 'OWN BRAND', 0, 0, 1, 4.9, 134],

        ['all-purpose-cleaners', 'Zepto Limescale Remover', 'zepto-limescale-remover', 'UM-ZPT-007', 'Zepto', 1, 200, 240, 88, '500ml',
         'Descaling spray for bathroom taps, showerheads, tiles, and hard-water stains.',
         'Rapidly dissolves calcium deposits and soap scum on chrome fittings and ceramic basins, restoring showroom shine.',
         null, 'direct', 'assets/img/products/limescale-remover.jpg', 'OWN BRAND', 0, 1, 0, 4.8, 176],

        ['all-purpose-cleaners', 'Zepto Furniture Cleaner', 'zepto-furniture-cleaner', 'UM-ZPT-008', 'Zepto', 1, 145, 175, 92, '500ml',
         'Dust-repellent wood conditioner & polish spray for teak, veneer, and MDF.',
         'Nourishes wooden doors, dining tables, and office desks with an anti-static satin shield.',
         null, 'direct', 'assets/img/products/furniture-cleaner.jpg', 'OWN BRAND', 0, 0, 0, 4.7, 140],

        // --- LADDERS (Promo Card 3 Featured!) ---
        ['ladder', 'Utilify 5-Step Aluminium A-Frame Ladder', 'hmbr-5-step-aluminium-ladder', 'UM-LDR-001', 'Utilify', 1, 4850, 5400, 18, 'pcs',
         'Lightweight aircraft-grade anodized aluminium 5-step folding ladder with tool tray.',
         'Rated up to 150 kg load capacity with anti-skid ribbed steps, rubber feet, and built-in top utility tray for paint cans and screwdrivers.',
         '[{"label":"4 Step (4.5 ft)","price":4250,"original_price":4800},{"label":"5 Step (5.5 ft)","price":4850,"original_price":5400},{"label":"6 Step (6.5 ft)","price":5650,"original_price":6300}]', 'view', 'assets/img/products/ladder-a-frame.jpg', 'OWN BRAND', 1, 0, 1, 4.9, 148],

        ['ladder', 'Utilify Telescopic Extension Ladder 12.5ft', 'hmbr-telescopic-extension-ladder', 'UM-LDR-002', 'Utilify', 1, 8200, 9100, 12, 'pcs',
         'Compact collapsible aluminium extension ladder extends up to 3.8 meters.',
         'Individual spring-loaded locking latches on every rung allow safe height adjustment; folds down cleanly to fit in a car trunk.',
         '[{"label":"10.5 ft (3.2m)","price":6950,"original_price":7800},{"label":"12.5 ft (3.8m)","price":8200,"original_price":9100},{"label":"16.5 ft (5.0m)","price":10800,"original_price":12200}]', 'view', 'assets/img/products/ladder-telescopic.jpg', 'OWN BRAND', 0, 1, 1, 4.9, 86],

        ['ladder', 'Foldable 3-Step Steel Stool Ladder', 'foldable-3-step-stool-ladder', 'UM-LDR-003', 'Trading', 0, 2650, 3000, 25, 'pcs',
         'Wide anti-slip platform 3-step folding household kitchen & library ladder.',
         'Powder-coated tubular steel frame with cushioned handrail and ultra-slim fold profile for closet storage.',
         null, 'direct', 'assets/img/products/ladder-step-stool.jpg', null, 0, 1, 0, 4.8, 112],

        // --- HOUSEHOLD SUPPLIES ---
        ['household-supplies', 'Spin Mop & Stainless Bucket Set', 'spin-mop-bucket-set', 'UM-HSD-003', 'Utilify', 1, 1450, 1750, 42, 'set',
         '360-degree stainless steel wringer spin mop with dual microfiber heads.',
         'Hands-free self-wringing spinner basket with telescopic handle and drainage plug makes floor mopping effortless.',
         '[{"label":"Standard 2-Head","price":1450,"original_price":1750},{"label":"Deluxe 4-Head","price":1790,"original_price":2150}]', 'view', 'assets/img/products/spin-mop.jpg', 'OWN BRAND', 1, 1, 1, 4.9, 230],

        ['household-supplies', 'Steel Wire Brush', 'steel-wire-brush', 'UM-HSD-004', 'Trading', 0, 228, 270, 75, 'pcs',
         'Heavy-duty curved wood-handle crimped steel wire brush for rust & grill cleaning.',
         'Dense high-tensile steel bristles remove weld slag, flaking paint, rust, and stubborn outdoor moss effortlessly.',
         null, 'direct', 'assets/img/products/wire-brush.jpg', null, 0, 0, 0, 4.7, 118],

        ['household-supplies', 'Door Seal Acoustic Weather Strip 5M', 'door-seal-strip-5m', 'UM-HSD-005', 'Trading', 0, 294, 350, 90, 'roll',
         'Self-adhesive silicone weatherproof door & window bottom draft stopper.',
         'Blocks dust, AC air leakage, insects, and street noise. Easy peel-and-stick installation for wood, glass, or aluminium doors.',
         null, 'direct', 'assets/img/products/wire-brush.jpg', null, 0, 1, 0, 4.8, 164],

        // --- LOCKS & KEYS ---
        ['locks-keys', 'Tower Bolt 8 Inch (Antique Copper)', 'tower-bolt-8-inch-ac', 'UM-LCK-002', 'Trading', 0, 120, 145, 200, 'pcs',
         'Solid heavy antique copper barrel slide tower bolt with matching screws.',
         'Smooth sliding pin mechanism for wooden main doors, bedroom doors, and balcony gates.',
         null, 'direct', 'assets/img/products/tower-bolt.jpg', null, 0, 0, 0, 4.8, 305],

        ['locks-keys', 'Chain Lock 020-150 Security', 'chain-lock-020-150', 'UM-LCK-003', 'Trading', 0, 666, 760, 44, 'pcs',
         '150cm hardened square-link steel bike & gate chain lock with protective sleeve.',
         'Nylon sleeve prevents scratches on motorbike alloys while hardened steel links resist bolt cutters.',
         null, 'direct', 'assets/img/products/chain-lock.jpg', null, 1, 0, 0, 4.9, 175],

        ['locks-keys', 'Mortise Lock (Big Size Stainless)', 'mortise-lock-big-size', 'UM-LCK-004', 'Utilify', 1, 1043, 1250, 35, 'set',
         'Complete brushed stainless steel mortise lock body, lever handles & brass cylinder.',
         'Heavy-duty reversible latch & 3-bolt deadbolt with 3 brass dimple keys for residential and office entrance doors.',
         '[{"label":"SS Satin","price":1043,"original_price":1250},{"label":"Antique Brass Pro","price":1290,"original_price":1490}]', 'view', 'assets/img/products/mortise-lock.jpg', 'OWN BRAND', 0, 0, 1, 4.9, 142],

        ['locks-keys', 'Handle Lock 8932 AC', 'handle-lock-8932-ac', 'UM-LCK-005', 'Trading', 0, 1960, 2290, 22, 'set',
         'Luxury antique brass architectural main door lever lock set.',
         'Precision-cast handle with quiet latch return spring and high-security euro cylinder.',
         '[{"label":"Antique Copper","price":1960,"original_price":2290},{"label":"Matte Black Premium","price":2190,"original_price":2550}]', 'view', 'assets/img/products/handle-lock.jpg', null, 0, 1, 1, 4.9, 78],

        // --- HAND TOOL KITS ---
        ['hand-tool-kits', 'Multi-Function Combination Plier 8"', 'combination-plier-8', 'UM-TLS-003', 'Utilify', 1, 672, 780, 68, 'pcs',
         'Forged CR-V steel 8-inch electrician & mechanic combination plier.',
         'Induction-hardened cutting edges cleanly slice copper & steel wire; insulated two-tone grip.',
         null, 'direct', 'assets/img/products/combination-plier.jpg', 'OWN BRAND', 0, 0, 1, 4.8, 224],

        ['hand-tool-kits', 'Measuring Tape 5M Rubberized', 'measuring-tape-5m', 'UM-TLS-004', 'Trading', 0, 203, 250, 135, 'pcs',
         '5-meter x 19mm shockproof nylon-coated steel measuring tape with dual scale.',
         'Clear metric & imperial markings with magnetic end hook and smooth thumb lock.',
         null, 'direct', 'assets/img/products/measuring-tape.jpg', null, 0, 0, 0, 4.8, 310],

        ['hand-tool-kits', 'Heavy Duty Claw Hammer 16oz', 'heavy-duty-claw-hammer', 'UM-TLS-005', 'Utilify', 1, 485, 560, 54, 'pcs',
         '16oz forged steel claw hammer with vibration-damping fiberglass handle.',
         'Balanced head for driving framing nails and curved claw for effortless nail pulling.',
         null, 'direct', 'assets/img/products/claw-hammer.jpg', 'OWN BRAND', 0, 1, 0, 4.9, 168],

        // --- ELECTRIC ITEMS ---
        ['electric-items', 'Cordless Electric Drill 21V Li-Ion', 'cordless-electric-drill-21v', 'UM-ELC-001', 'Utilify', 1, 3450, 4100, 24, 'kit',
         '21V brushless cordless drill driver with 2 batteries, charger & 18+1 torque clutch.',
         '2-speed variable transmission (0-1450 RPM) with LED work light and keyless 10mm chuck for wood, metal, and masonry.',
         '[{"label":"Single Battery Kit","price":3450,"original_price":4100},{"label":"Dual Battery + 24pc Case","price":4490,"original_price":5200}]', 'view', 'assets/img/products/cordless-drill.jpg', 'OWN BRAND', 1, 1, 1, 4.9, 195],

        ['electric-items', 'Digital Clamp Multimeter Tester', 'digital-clamp-multimeter', 'UM-ELC-002', 'Trading', 0, 1150, 1380, 38, 'pcs',
         'Auto-ranging AC/DC voltage, clamp current, resistance & continuity meter.',
         'Backlit LCD display with NCV non-contact voltage detector and test leads included.',
         null, 'direct', 'assets/img/products/clamp-multimeter.jpg', null, 0, 1, 0, 4.8, 127],

        ['electric-items', '4-Way Surge Power Extension Socket', 'extension-socket-4way', 'UM-ELC-003', 'Trading', 0, 540, 650, 84, 'pcs',
         'Heavy-duty 3-meter copper cord 4-socket multi-plug with individual switches.',
         'Fire-retardant polycarbonate shell with surge protection and child safety shutters.',
         null, 'direct', 'assets/img/products/extension-socket.jpg', null, 0, 0, 0, 4.7, 250],

        ['electric-items', 'LED Rechargeable Work Floodlight 30W', 'led-work-floodlight-30w', 'UM-ELC-004', 'Trading', 0, 890, 1080, 46, 'pcs',
         'Portable waterproof 30W COB LED emergency & workshop stand light.',
         '3 brightness modes + SOS flash with USB power-bank output and 6-hour battery runtime.',
         null, 'direct', 'assets/img/products/led-floodlight.jpg', null, 0, 1, 1, 4.9, 144],

        // --- GLUE & ADHESIVES ---
        ['glue-and-adhesives', 'Hot Melt Glue Gun 60W + 10 Sticks', 'hot-melt-glue-gun-60w', 'UM-GLU-001', 'Utilify', 1, 460, 550, 76, 'kit',
         'Fast-heat 60W electric hot glue gun with precision copper nozzle & 10 sticks.',
         'Heats up in 90 seconds for wood, fabric, electronics DIY, craft bonding, and household repairs.',
         null, 'direct', 'assets/img/products/glue-gun.jpg', 'OWN BRAND', 1, 0, 1, 4.8, 288],

        ['glue-and-adhesives', 'Epoxy Steel Cold Weld Adhesive', 'epoxy-steel-adhesive', 'UM-GLU-002', 'Trading', 0, 240, 290, 110, 'pcs',
         'Two-part rapid cure high-strength metal, pipe & ceramic epoxy bond.',
         'Sets in 5 minutes and cures steel-hard to seal leaks, cracks, and broken tool housings.',
         null, 'direct', 'assets/img/products/epoxy-adhesive.jpg', null, 0, 0, 0, 4.8, 192],

        ['glue-and-adhesives', 'Clear Silicone Sealant Tube 300ml', 'clear-silicone-sealant', 'UM-GLU-003', 'Trading', 0, 310, 370, 95, 'tube',
         '100% waterproof anti-fungal acetoxy silicone gap sealant for glass & sinks.',
         'Flexible permanently waterproof seal for kitchen basins, bathroom tiles, and aluminum window frames.',
         null, 'direct', 'assets/img/products/silicone-sealant.jpg', null, 0, 1, 0, 4.7, 174],

        // --- PAINT TOOLS ---
        ['paint-tools', 'Utilify Pro Paint Brush Set (3-Pack)', 'hmbr-pro-paint-brush-set', 'UM-PNT-001', 'Utilify', 1, 435, 520, 82, 'set',
         '1", 2" & 3" thick natural-synthetic blend bristle wall & wood paint brushes.',
         'Zero-shed ferrule and lacquered hardwood handle deliver smooth, streak-free emulsion and enamel coats.',
         null, 'direct', 'assets/img/products/paint-brush-set.jpg', 'OWN BRAND', 0, 0, 1, 4.8, 185],

        ['paint-tools', 'Paint Roller, Tray & Putty Scraper Kit', 'paint-roller-tray-kit', 'UM-PNT-002', 'Trading', 0, 580, 690, 58, 'kit',
         '9-inch high-density microfiber roller frame with ribbed paint tray & steel scraper.',
         'Covers large interior walls fast with minimal splatter; reusable deep-well plastic tray.',
         null, 'direct', 'assets/img/products/paint-roller-kit.jpg', null, 0, 1, 0, 4.8, 146],

        // --- GARDENING EXTRA ---
        ['gardening-products', 'Reinforced Garden Hose Pipe 15M', 'garden-hose-pipe-15m', 'UM-GRD-003', 'Trading', 0, 890, 1050, 36, 'roll',
         '3-layer anti-kink flexible PVC braided garden & car wash water hose.',
         'Weather-resistant UV-protected hose handles high water pressure without twisting or bursting.',
         null, 'direct', 'assets/img/products/garden-hose.jpg', null, 0, 1, 0, 4.8, 132],

        ['gardening-products', 'Hand Trowel, Fork & Cultivator 3pc Set', 'garden-trowel-set-3pc', 'UM-GRD-004', 'Trading', 0, 360, 430, 62, 'set',
         'Rust-proof stainless steel potting trowel, transplanter & 3-prong cultivator.',
         'Ergonomic soft-grip handles designed for rooftop gardens, balcony pots, and flowerbeds.',
         null, 'direct', 'assets/img/products/garden-trowel-set.jpg', null, 0, 0, 0, 4.8, 155],

        // --- INSECT & PEST CONTROL ---
        ['insect-and-pest-control', 'Zepto Mosquito & Flying Insect Spray', 'zepto-mosquito-spray', 'UM-PST-001', 'Zepto', 1, 290, 340, 140, '400ml',
         'Fast-knockdown indoor mosquito, fly, and dengue vector control aerosol.',
         'Low-odor formulation instantly clears bedrooms and living areas with lasting barrier effect.',
         null, 'direct', 'assets/img/products/insect-spray.jpg', 'OWN BRAND', 1, 0, 0, 4.8, 265],

        ['insect-and-pest-control', 'Ultrasonic Pest & Rodent Repeller', 'ultrasonic-pest-repeller', 'UM-PST-002', 'Trading', 0, 650, 790, 50, 'pcs',
         'Chemical-free wall plug-in dual-frequency ultrasonic pest deterrent.',
         'Safe around family and pets; emits sweeping acoustic pulses uncomfortable for mice, cockroaches, and mosquitoes.',
         null, 'direct', 'assets/img/products/ultrasonic-repeller.jpg', null, 0, 1, 1, 4.7, 138],

        // --- ANIMALS & PET SUPPLIES ---
        ['animals-pet-supplies', 'Double Stainless Steel Pet Feeder Bowl', 'double-pet-feeder-bowl', 'UM-PET-001', 'Trading', 0, 440, 520, 48, 'set',
         'Twin food-grade stainless bowls on anti-spill non-slip silicone base mat.',
         'Dishwasher-safe removable bowls prevent tipping and keep floors clean for cats and dogs.',
         null, 'direct', 'assets/img/products/pet-bowl.jpg', null, 0, 1, 0, 4.9, 119],

        ['animals-pet-supplies', 'Pet Grooming Deshedding Brush', 'pet-deshedding-brush', 'UM-PET-002', 'Trading', 0, 320, 390, 65, 'pcs',
         'Self-cleaning gentle stainless steel bristle brush for cats and dogs.',
         'One-click fur release button removes loose undercoat hair effortlessly while massaging skin.',
         null, 'direct', 'assets/img/products/pet-brush.jpg', null, 0, 0, 0, 4.8, 130],

        // --- ADDITIONAL TOP PILL CATEGORIES (so every header pill works!) ---
        ['baby-toddler', 'Baby Safety Cabinet & Drawer Locks (6-Pack)', 'baby-safety-cabinet-locks', 'UM-BBY-001', 'Trading', 0, 260, 320, 80, 'pack',
         'Tool-free 3M adhesive child-proof safety latches for cabinets and fridge.',
         'Keeps toddlers away from cleaning chemicals, tools, and sharp kitchen drawers safely.',
         null, 'direct', 'assets/img/products/baby-safety-industrial.jpg', null, 0, 1, 0, 4.9, 108],

        ['business-industrial', 'Industrial Safety Helmet & Cut-Resistant Gloves', 'industrial-safety-helmet-gloves', 'UM-IND-001', 'Utilify', 1, 780, 920, 40, 'set',
         'ABS ventilated construction hard hat paired with nitrile-grip safety gloves.',
         'Certified impact protection kit for site engineers, warehouse teams, and home contractors.',
         null, 'direct', 'assets/img/products/baby-safety-industrial.jpg', 'OWN BRAND', 0, 0, 1, 4.9, 96],
    ];

    $prodStmt = $pdo->prepare('
        INSERT IGNORE INTO products (
            category_id, name, slug, sku, brand, is_own_brand, price, original_price, stock, unit,
            short_description, description, variants_json, card_style, image_url, badge_text,
            is_top_sale, is_new_arrival, is_featured, rating_avg, sales_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ');

    foreach ($products as $p) {
        $catSlug = $p[0];
        $p[0] = $catMap[$catSlug];
        $prodStmt->execute($p);
    }
    }
    $prodMap = [];
    foreach ($pdo->query('SELECT id, slug FROM products')->fetchAll() as $row) {
        $prodMap[$row['slug']] = (int)$row['id'];
    }

    // Safe one-time upgrade: convert legacy string-array variants on seeded SKUs to priced objects without touching custom products
    $variantUpgrades = [
        'UM-LCK-001' => '[{"label":"60mm Standard","price":532,"original_price":620},{"label":"70mm Heavy Duty","price":690,"original_price":790}]',
        'UM-ZPT-001' => '[{"label":"500 ml","price":165,"original_price":195},{"label":"1 Litre","price":295,"original_price":345},{"label":"5 Litre Can","price":1180,"original_price":1390}]',
        'UM-TLS-001' => '[{"label":"6-Piece Case","price":119,"original_price":150},{"label":"12-Piece Pro","price":245,"original_price":295}]',
        'UM-TLS-002' => '[{"label":"600g Compact","price":910,"original_price":1050},{"label":"800g Heavy","price":1190,"original_price":1380}]',
        'UM-CAR-001' => '[{"label":"Standard 6-in-1 Kit (500ml)","price":1250,"original_price":1590},{"label":"Pro Kit + 1L Gel Shampoo","price":1590,"original_price":1950}]',
        'UM-ZPT-006' => '[{"label":"1 Litre","price":500,"original_price":580},{"label":"2 Litre","price":920,"original_price":1080}]',
        'UM-LDR-001' => '[{"label":"4 Step (4.5 ft)","price":4250,"original_price":4800},{"label":"5 Step (5.5 ft)","price":4850,"original_price":5400},{"label":"6 Step (6.5 ft)","price":5650,"original_price":6300}]',
        'UM-LDR-002' => '[{"label":"10.5 ft (3.2m)","price":6950,"original_price":7800},{"label":"12.5 ft (3.8m)","price":8200,"original_price":9100},{"label":"16.5 ft (5.0m)","price":10800,"original_price":12200}]',
        'UM-HSD-003' => '[{"label":"Standard 2-Head","price":1450,"original_price":1750},{"label":"Deluxe 4-Head","price":1790,"original_price":2150}]',
        'UM-LCK-004' => '[{"label":"SS Satin","price":1043,"original_price":1250},{"label":"Antique Brass Pro","price":1290,"original_price":1490}]',
        'UM-LCK-005' => '[{"label":"Antique Copper","price":1960,"original_price":2290},{"label":"Matte Black Premium","price":2190,"original_price":2550}]',
        'UM-ELC-001' => '[{"label":"Single Battery Kit","price":3450,"original_price":4100},{"label":"Dual Battery + 24pc Case","price":4490,"original_price":5200}]',
    ];
    $chkVar = $pdo->prepare('SELECT id, variants_json FROM products WHERE sku = ? LIMIT 1');
    $updVar = $pdo->prepare('UPDATE products SET variants_json = ? WHERE id = ?');
    foreach ($variantUpgrades as $sku => $vJson) {
        $chkVar->execute([$sku]);
        $row = $chkVar->fetch();
        if ($row && !empty($row['variants_json']) && strpos($row['variants_json'], '"label"') === false) {
            $updVar->execute([$vJson, (int)$row['id']]);
        }
    }

    // 4. Seed Coupons
    $coupons = [
        ['UTILITY10', 'percent', 10, 500, 1, '2027-12-31'],
        ['ZEPTO15', 'percent', 15, 400, 1, '2027-12-31'],
        ['WELCOME50', 'fixed', 50, 300, 1, '2027-12-31'],
        ['UTILIFY100', 'fixed', 100, 1200, 1, '2027-12-31'],
    ];
    $cpStmt = $pdo->prepare('INSERT IGNORE INTO coupons (code, discount_type, discount_value, min_order_amount, is_active, expires_at) VALUES (?, ?, ?, ?, ?, ?)');
    foreach ($coupons as $cp) {
        $cpStmt->execute($cp);
    }

    // 5. Seed initial sample orders ONLY if orders table is empty (preserve existing user orders!)
    $existingOrdersCount = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
    if ($existingOrdersCount === 0) {

    // Order 1: Out for Delivery (Assigned to Kamrul Hasan, Customer Ariful Islam) - connects all 3!
    $pdo->prepare('
        INSERT INTO orders (order_code, customer_id, delivery_man_id, customer_name, customer_phone, delivery_city, delivery_address, order_notes, subtotal, delivery_fee, discount_amount, coupon_code, total_amount, payment_method, payment_status, status, delivery_otp, rider_commission, assigned_at, picked_up_at, out_for_delivery_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW() - INTERVAL 2 HOUR, NOW() - INTERVAL 1 HOUR, NOW() - INTERVAL 25 MINUTE)
    ')->execute([
        'UM-2026-1001', 2, 4, 'Ariful Islam', '+880 1711-223344', 'Dhaka',
        'House 24, Road 7, Dhanmondi, Dhaka 1205', 'Call before reaching the main gate.',
        1415.00, 60.00, 0.00, null, 1475.00, 'COD', 'unpaid', 'out_for_delivery', '4829', 60.00
    ]);
    $order1 = (int)$pdo->lastInsertId();

    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order1, $prodMap['car-bike-wash-kit-combo'], 'Car & Bike Wash Kit (6-in-1 Combo)', 'Standard 6-in-1 Kit', 1250.00, 1, 1250.00]);
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order1, $prodMap['clean-ol'], 'Clean Ol', '500 ml', 165.00, 1, 165.00]);

    add_timeline_seed($pdo, $order1, 'pending', 'Ariful Islam', 'customer', 'Order placed via Utilify Storefront (COD).');
    add_timeline_seed($pdo, $order1, 'confirmed', 'Utilify Admin', 'admin', 'Order verified & packed at Dhaka warehouse.');
    add_timeline_seed($pdo, $order1, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Delivery Rider Kamrul Hasan.');
    add_timeline_seed($pdo, $order1, 'picked_up', 'Kamrul Hasan', 'delivery', 'Parcel picked up from warehouse.');
    add_timeline_seed($pdo, $order1, 'out_for_delivery', 'Kamrul Hasan', 'delivery', 'Rider is on the way to Dhanmondi. Delivery OTP sent to customer.');

    $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')->execute([$order1, 2, 'customer', 'Please ask the rider to call when near Road 7 corner.']);
    $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')->execute([$order1, 1, 'admin', 'Noted! Assigned Kamrul Hasan (Bike) to deliver within 45 minutes.']);
    $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')->execute([$order1, 4, 'delivery', 'Assalamu Alaikum! I am crossing Science Lab now, reaching in 10 mins. Please keep OTP 4829 ready.']);

    // Order 2: Pending (Waiting for Admin confirmation & Rider assignment)
    $pdo->prepare('
        INSERT INTO orders (order_code, customer_id, delivery_man_id, customer_name, customer_phone, delivery_city, delivery_address, order_notes, subtotal, delivery_fee, discount_amount, coupon_code, total_amount, payment_method, payment_status, status, delivery_otp, rider_commission)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ')->execute([
        'UM-2026-1002', 3, null, 'Nusrat Jahan', '+880 1819-445566', 'Dhaka',
        'Flat 4B, Block C, Bashundhara R/A, Dhaka 1229', 'Deliver afternoon please.',
        1442.00, 60.00, 144.20, 'UTILITY10', 1357.80, 'bKash', 'paid', 'pending', '7315', 60.00
    ]);
    $order2 = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order2, $prodMap['pad-lock-obround'], 'Pad Lock Obround', '60mm Standard', 532.00, 1, 532.00]);
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order2, $prodMap['axe-fibre-glass-handle'], 'Axe with Fibre Glass Handle', '800g Heavy', 910.00, 1, 910.00]);
    add_timeline_seed($pdo, $order2, 'pending', 'Nusrat Jahan', 'customer', 'Order placed and paid via bKash. Waiting for Admin confirmation.');
    $pdo->prepare('INSERT INTO order_messages (order_id, sender_id, sender_role, message) VALUES (?, ?, ?, ?)')->execute([$order2, 3, 'customer', 'Paid via bKash, please confirm and assign a rider for Bashundhara.']);

    // Order 3: Delivered & COD Collected (by Shakib Mia)
    $pdo->prepare('
        INSERT INTO orders (order_code, customer_id, delivery_man_id, customer_name, customer_phone, delivery_city, delivery_address, order_notes, subtotal, delivery_fee, discount_amount, coupon_code, total_amount, payment_method, payment_status, status, delivery_otp, cod_collected_amount, rider_commission, assigned_at, picked_up_at, out_for_delivery_at, delivered_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 22 HOUR, NOW() - INTERVAL 20 HOUR, NOW() - INTERVAL 19 HOUR)
    ')->execute([
        'UM-2026-1003', 2, 5, 'Ariful Islam', '+880 1711-223344', 'Dhaka',
        'House 24, Road 7, Dhanmondi, Dhaka 1205', 'Leave with security if unavailable.',
        749.00, 60.00, 0.00, null, 809.00, 'COD', 'cod_collected', 'delivered', '9042', 809.00, 60.00
    ]);
    $order3 = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order3, $prodMap['pruning-shear'], 'Pruning Shear', '', 308.00, 1, 308.00]);
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order3, $prodMap['water-spray'], 'Water Spray', '', 322.00, 1, 322.00]);
    $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, variant, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)')->execute([$order3, $prodMap['precision-screwdriver-set'], 'Precision Screwdriver Set', '6-Piece Case', 119.00, 1, 119.00]);
    add_timeline_seed($pdo, $order3, 'pending', 'Ariful Islam', 'customer', 'Order placed (COD).');
    add_timeline_seed($pdo, $order3, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Shakib Mia.');
    add_timeline_seed($pdo, $order3, 'delivered', 'Shakib Mia', 'delivery', 'Delivered with OTP verification. COD BDT 809 collected.');

    // 6. Notifications for all 3 roles
    $notifStmt = $pdo->prepare('INSERT INTO notifications (user_id, order_id, title, body, type) VALUES (?, ?, ?, ?, ?)');
    $notifStmt->execute([1, $order2, 'New Order UM-2026-1002', 'Nusrat Jahan placed a new order (BDT 1,357.80). Ready for rider assignment.', 'order']);
    $notifStmt->execute([2, $order1, 'Order UM-2026-1001 Out for Delivery', 'Kamrul Hasan is on the way! Share OTP 4829 at delivery.', 'delivery']);
    $notifStmt->execute([4, $order1, 'Active Delivery: UM-2026-1001', 'Deliver to Ariful Islam, Dhanmondi. Collect COD BDT 1,475.', 'dispatch']);

    // 7. Sample Callback Requests
    $cbStmt = $pdo->prepare('INSERT INTO callback_requests (user_id, name, phone, topic, preferred_time, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $cbStmt->execute([2, 'Ariful Islam', '+880 1711-223344', 'Bulk Ladder Order Inquiry', '10:00 AM - 1:00 PM', 'Need 4 pieces of 5-Step Aluminium Ladder for office facility.', 'new']);
    $cbStmt->execute([null, 'Tanvir Ahmed', '+880 1755-908070', 'Zepto Dealer Pricing', 'Anytime', 'Interested in bulk Zepto Clean Ol & Glass Cleaner cartons.', 'called']);

    // 8. Sample Product Reviews
    $revStmt = $pdo->prepare('INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)');
    $revStmt->execute([$prodMap['pad-lock-obround'], 2, 5, 'Very heavy stainless steel body, keys turn smoothly. Great quality!']);
    $revStmt->execute([$prodMap['clean-ol'], 3, 5, 'Clean Ol removes stubborn tiles stain effortlessly. Fast delivery in Dhaka.']);
    $revStmt->execute([$prodMap['car-bike-wash-kit-combo'], 2, 5, 'Everything needed to wash my car at home. Spray nozzle pressure is great.']);
    }

    // 9. Seed default Hero Posters ONLY if hero_banners table is empty (preserve Admin added/deleted posters!)
    if ((int)$pdo->query('SELECT COUNT(*) FROM hero_banners')->fetchColumn() === 0) {
        $hbStmt = $pdo->prepare('
            INSERT INTO hero_banners (
                title, subtitle, badge_text, slide_type, image_url, bg_gradient,
                cta_text, action_type, action_value, product_ids_json, show_overlay, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        ');
        $kitIds = array_values(array_filter([
            $prodMap['car-bike-gel-shampoo'] ?? null,
            $prodMap['high-pressure-spray-nozzle'] ?? null,
            $prodMap['micro-fiber-towel-pack'] ?? null,
            $prodMap['zepto-glass-cleaner'] ?? null,
            $prodMap['quick-hose-connector'] ?? null,
            $prodMap['glass-wiper-squeegee'] ?? null,
        ]));
        $cleanIds = array_values(array_filter([
            $prodMap['clean-ol'] ?? null,
            $prodMap['zepto-glass-cleaner'] ?? null,
            $prodMap['zepto-kitchen-degreaser'] ?? null,
        ]));
        $toolIds = array_values(array_filter([
            $prodMap['hmbr-5-step-aluminium-ladder'] ?? null,
            $prodMap['cordless-electric-drill-21v'] ?? null,
            $prodMap['pad-lock-obround'] ?? null,
        ]));

        $hbStmt->execute([
            'Car & Bike Wash Kit',
            'এক কাজেই আপনার গাড়ি/বাইক পরিষ্কার',
            'CAR & BIKE WASH KIT',
            'car_kit',
            'assets/img/hero-car-wash.jpg',
            'linear-gradient(125deg, #0a3c8c 0%, #0d2235 100%)',
            'Wash Kit',
            'category',
            'car-care',
            json_encode($kitIds),
            1,
            1
        ]);
        $hbStmt->execute([
            'Complete Home Care Cleaning Solutions',
            'Clean Ol, Glass Cleaner, Kitchen Degreaser, Marble Cleaner & Dish Wash delivered across Bangladesh.',
            'UTILIFY OWN BRAND — ZEPTO',
            'promo',
            null,
            'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)',
            'Shop Zepto Own Brand',
            'own_brand',
            '1',
            json_encode($cleanIds),
            1,
            2
        ]);
        $hbStmt->execute([
            'Heavy-Duty Tools, Ladders & Locks',
            '21V Cordless Drills, Aluminium A-Frame Ladders, Obround Padlocks & Precision Hand Tool Kits.',
            'UTILIFY TOOLS & HARDWARE',
            'promo',
            null,
            'linear-gradient(125deg, #091826 0%, #243b55 100%)',
            'Explore Tools & Hardware',
            'category',
            'hand-tool-kits',
            json_encode($toolIds),
            1,
            3
        ]);
    }

    // 10. Seed default Campaign Offer Card in site_settings ONLY if missing
    $hasCamp = (int)$pdo->query("SELECT COUNT(*) FROM site_settings WHERE setting_key = 'campaign_offer'")->fetchColumn();
    if ($hasCamp === 0) {
        $c1 = $pdo->query("SELECT id FROM coupons WHERE code = 'UTILITY10' LIMIT 1")->fetchColumn();
        $c2 = $pdo->query("SELECT id FROM coupons WHERE code = 'ZEPTO15' LIMIT 1")->fetchColumn();
        $campJson = json_encode([
            'badge' => 'Campaign Offer',
            'title' => 'Smart Utility Deals',
            'primary_coupon_id' => $c1 ? (int)$c1 : 0,
            'secondary_coupon_id' => $c2 ? (int)$c2 : 0,
            'custom_note' => 'on cleaners & home tools!',
            'cta_text' => 'View Featured Offers',
            'target_tab' => 'featured',
        ]);
        $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES ('campaign_offer', ?)")->execute([$campJson]);
    }

    $msg = [
        'ok' => true,
        'message' => 'Utilify database initialized/updated safely without deleting existing users or orders!',
        'counts' => [
            'users' => (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'categories' => (int)$pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn(),
            'products' => (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn(),
            'orders' => (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
            'hero_banners' => (int)$pdo->query('SELECT COUNT(*) FROM hero_banners')->fetchColumn(),
        ],
    ];

    if ($isCli) {
        echo json_encode($msg, JSON_PRETTY_PRINT) . PHP_EOL;
    } else {
        header('Content-Type: application/json');
        echo json_encode($msg);
    }
} catch (Throwable $e) {
    if ($isCli) {
        fwrite(STDERR, 'Seed error: ' . $e->getMessage() . PHP_EOL);
        exit(1);
    }
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}

function add_timeline_seed(PDO $pdo, int $orderId, string $status, string $actorName, string $actorRole, string $note): void {
    $stmt = $pdo->prepare('INSERT INTO order_timeline (order_id, status, actor_name, actor_role, note) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$orderId, $status, $actorName, $actorRole, $note]);
}
