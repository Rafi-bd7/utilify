<div align="center">
  <img src="assets/img/utilify-logo.png" width="170" alt="Utilify Logo"/>
  <h1>Utilify — Full-Stack Connected E-Commerce Platform</h1>
  <p>A complete, production-style e-commerce web application built with <b>HTML5, CSS3, Vanilla JavaScript, PHP 8 (PDO), and XAMPP MySQL</b>, inspired by <code>utilitymart.shop</code>.<br/>
  Designed around a <b>3-role connected architecture</b> (<b>Customer</b>, <b>Admin</b>, and <b>Delivery Man</b>) with live order tracking, 4-digit OTP delivery verification, dynamic Hero Posters &amp; Campaign Offers, per-variant pricing, Official Company Rider Licenses (with photo &amp; PDF export), and PDF Order Receipts.</p>

  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"/>
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3"/>
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript"/>
    <img src="https://img.shields.io/badge/PHP_8-777BB4?style=for-the-badge&logo=php&logoColor=white" alt="PHP 8"/>
    <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL"/>
    <img src="https://img.shields.io/badge/XAMPP-FB7A24?style=for-the-badge&logo=xampp&logoColor=white" alt="XAMPP"/>
  </p>

  <table>
    <tr>
      <td align="center" width="50%">
        <img src="assets/img/hero-car-wash.jpg" width="100%" alt="Utilify Car & Bike Wash Kit Showcase"/>
        <br/><sub><b>Dynamic Storefront Hero Banner</b></sub>
      </td>
      <td align="center" width="50%">
        <img src="assets/img/promo-home-care.jpg" width="100%" alt="Utilify Own Brand Home Care Showcase"/>
        <br/><sub><b>Own Brand Campaign Showcase</b></sub>
      </td>
    </tr>
  </table>
</div>

---

## 1. Live Local URLs (XAMPP)

Ensure **Apache** and **MySQL** are running in the XAMPP Control Panel, then open:

| Page | URL | Purpose |
| :--- | :--- | :--- |
| **Storefront** | `http://localhost/utilitymart/` | Hero slider, promo cards, 12 Shop-by-Category icons, tabbed product showcase, search, cart & checkout |
| **Customer & Rider Login / Register** | `http://localhost/utilitymart/login.html` | Sign in (Customer, Delivery Rider, or Admin) and self-register with profile photo upload |
| **Admin Portal Login** | `http://localhost/utilitymart/admin-login.html` | Dedicated Operations Admin login gateway |
| **Verify Rider License (Public)** | `http://localhost/utilitymart/verify-rider.html` | Public checker by Rider Badge ID (`UTL-RDR-...`) or Phone to verify company delivery personnel |
| **Customer Portal** | `http://localhost/utilitymart/customer-dashboard.html` | 6-step live order tracker, 4-digit OTP, rider contact & license view, PDF receipt download, 3-way chat, wishlist & profile |
| **Admin Operations Console** | `http://localhost/utilitymart/admin-dashboard.html` | Analytics, order dispatch, rider license verification, COD settlement, product & variant CRUD, hero posters, campaign card & coupons, call requests & login logs |
| **Delivery Man Portal** | `http://localhost/utilitymart/delivery-dashboard.html` | Availability toggle, assigned parcels, OTP-verified delivery completion, COD ledger, PDF slip, and Official Company License ID card |

---

## 2. Support & Hotline Contact

- **Phone Call & WhatsApp Support:** `01940538340`
- Available from the storefront top utility bar, floating WhatsApp widget, product detail modal, customer portal, PDF order receipts, and official rider license cards.
- Visitors can also submit **Request a Call** forms directly to the Admin Console (`callback_requests` table).

---

## 3. Tech Stack & Folder Structure

- **Frontend:** HTML5, CSS3 (`styles.css`, `portals.css`), Vanilla JavaScript (`api.js`, `storefront.js`, `customer.js`, `admin.js`, `delivery.js`)
- **Backend:** PHP 8 (`api/*.php`) with PDO prepared statements & session authentication
- **Database:** XAMPP MySQL (`utilitymart_db`)
- **PDF Generation:** Zero-dependency native ISO PDF 1.4 generators (`api/receipt.php`, `api/license_pdf.php`) with embedded JPEG logo & rider photos

```text
utilitymart/                       (Synced between C:\xampp\htdocs\utilitymart\ and D:\Nayem\)
├── index.html                     Main storefront
├── login.html                     Customer & Rider registration + sign in
├── admin-login.html               Dedicated Admin sign in page
├── verify-rider.html              Public Company Delivery Rider license checker
├── customer-dashboard.html        Customer portal
├── admin-dashboard.html           Admin operations console
├── delivery-dashboard.html        Delivery Man portal
├── README.md                      Project documentation
├── database/
│   └── utilitymart_db.sql         Non-destructive MySQL schema (16 tables)
├── api/
│   ├── config.php                 DB connection, auth helpers, variant price resolver, avatar uploader
│   ├── auth.php                   Login, registration (+photo upload), avatar update, activity logging
│   ├── products.php               Catalog filtering, search, reviews, Admin product & variant CRUD
│   ├── banners.php                Dynamic Hero Posters CRUD, banner upload & Homepage Campaign Card settings
│   ├── cart.php                   Cart persistence, wishlist toggle, coupon validation
│   ├── orders.php                 Checkout, Admin rider dispatch, Rider OTP delivery, COD settlement & 3-way chat
│   ├── support.php                Notifications, callback requests, public rider verify, admin analytics & coupons
│   ├── receipt.php                Downloadable PDF Order Receipt (with Utilify logo, date/time & itemized totals)
│   ├── license_pdf.php            Downloadable Official Company Delivery License PDF (with rider photo & logo)
│   └── seed.php                   Non-destructive schema migrator & initial catalog seeder
└── assets/
    ├── css/                       styles.css, portals.css
    ├── js/                        api.js, storefront.js, customer.js, admin.js, delivery.js
    └── img/                       Utilify logos, hero/promo banners, products/, avatars/, uploads/, banners/
```

---

## 4. Database Setup (`utilitymart_db`)

1. Start **Apache** and **MySQL** in XAMPP.
2. Schema & initial data are already configured in `utilitymart_db` (`127.0.0.1`, user `root`, blank password `""`).
3. To initialize on a fresh XAMPP setup safely (without wiping existing users, products, orders, or banners), run:
   ```bash
   C:\xampp\php\php.exe C:\xampp\htdocs\utilitymart\api\seed.php
   ```
   Or import `database/utilitymart_db.sql` via **phpMyAdmin** (`http://localhost/phpmyadmin`).

### Database Tables (`16` Tables)
`users`, `categories`, `products`, `wishlists`, `cart_items`, `coupons`, `orders`, `order_items`, `order_messages`, `order_timeline`, `notifications`, `callback_requests`, `reviews`, `login_logs`, `hero_banners`, `site_settings`.

---

## 5. Key Features & Connected Workflow

### A. Specific Admin & Self-Service Registration
- **Admin Account:** One dedicated Admin (`admin@utilify.shop` / `Admin@123`). Admin can sign in from any login form (`index.html` modal, `login.html`, or `admin-login.html`). Self-registration for Admin is disabled.
- **Customer & Delivery Rider Registration:** Users register on `login.html` or storefront modal with **Profile Picture Upload** (cropped cleanly to `400x400` JPEG in browser before upload).
- **Persistent Registration & Login Audit:** Every signup and login updates `users.last_login_at`, `login_count`, and writes a permanent audit row to `login_logs` visible in the Admin Console.

### B. Official Company Delivery Rider License
- Delivery Riders register with **Vehicle Type**, **NID / Driving License Number**, and **Profile Photo**, automatically receiving a unique Badge ID (`UTL-RDR-YYYY-XXXX`) in `pending` state.
- Admin reviews and clicks **Verify License** in the Admin Console before assigning orders.
- Customers, Riders, Admin, and the public (`verify-rider.html`) can inspect the **Digital License Card** or download the **Official PDF License** (`api/license_pdf.php`) displaying the **Utilify logo, rider portrait photo, NID/DL, issue/expiry dates, and verification status**.

### C. Connected 3-Way Order Lifecycle & PDF Receipts
1. **Checkout & Order Receipt:** Customer places order (with Dhaka `BDT 60` / Outside Dhaka `BDT 120` delivery fee, free Dhaka delivery >= `BDT 3,000`, and coupon codes). Server computes authoritative **per-variant prices** (`500 ml` vs `1 Litre` vs `5 Litre Can`, `4 Step` vs `6 Step`, etc.) and generates a **4-digit Delivery OTP**. Customer, Admin, and Rider can download a **PDF Order Receipt** (`api/receipt.php`) with the Utilify logo, order date/time (BST), customer details, itemized pricing, and OTP.
2. **Admin Dispatch:** Admin confirms orders and assigns a **Verified** Delivery Rider, notifying both Customer and Rider instantly.
3. **Rider Delivery & OTP Handoff:** Rider updates status (`Picked Up` -> `Out for Delivery`) and enters the Customer's **4-digit OTP** to complete delivery. COD cash collected is tracked for Admin **COD Settlement**.
4. **3-Way Live Order Chat:** Customer, Admin, and Assigned Delivery Rider communicate inside the same order thread with real-time polling notifications.

### D. Dynamic Homepage & Product Variant Management (Admin)
- **Hero Posters & Banners:** Admin can add **Smart Campaign Posters** (choose tag, headline, gradient, CTA, target category/product, and 3 showcase products) or upload **Custom Poster Images**, toggle visibility, and delete slides.
- **Campaign Offer Card:** Admin selects active promo coupons and configures the percentage/fixed discount (`UTILITY10`, `ZEPTO15`, or custom codes) displayed live on the homepage Campaign Offer card.
- **Per-Variant Product Pricing:** Admin uses the interactive **Variant Option Builder** to set distinct prices and MRPs for different sizes, weights, or quality tiers; Customers see live price updates as they switch variants.

---

## 6. Recommended GitHub Topics

`ecommerce` • `php` • `mysql` • `javascript` • `html5` • `css3` • `xampp` • `otp-verification` • `pdf-generator` • `delivery-tracking`
