-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 13, 2026 at 08:06 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `utilitymart_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `callback_requests`
--

CREATE TABLE `callback_requests` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `name` varchar(120) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `topic` varchar(150) NOT NULL DEFAULT 'Product / Order Inquiry',
  `preferred_time` varchar(80) NOT NULL DEFAULT 'Anytime',
  `notes` text DEFAULT NULL,
  `status` enum('new','called','resolved') NOT NULL DEFAULT 'new',
  `admin_note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `callback_requests`
--

INSERT INTO `callback_requests` (`id`, `user_id`, `name`, `phone`, `topic`, `preferred_time`, `notes`, `status`, `admin_note`, `created_at`) VALUES
(1, 2, 'Ariful Islam', '+880 1711-223344', 'Bulk Ladder Order Inquiry', '10:00 AM - 1:00 PM', 'Need 4 pieces of 5-Step Aluminium Ladder for office facility.', 'resolved', '', '2026-12-13 17:45:08'),
(2, NULL, 'Tanvir Ahmed', '+880 1755-908070', 'Zepto Dealer Pricing', 'Anytime', 'Interested in bulk Zepto Clean Ol & Glass Cleaner cartons.', 'resolved', '', '2026-12-13 17:45:08');

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `variant` varchar(80) NOT NULL DEFAULT '',
  `quantity` int(11) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `icon_key` varchar(60) NOT NULL,
  `nav_group` varchar(80) NOT NULL,
  `display_order` int(11) NOT NULL DEFAULT 0,
  `show_in_grid` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `slug`, `icon_key`, `nav_group`, `display_order`, `show_in_grid`) VALUES
(1, 'Ladder', 'ladder', 'ladder', 'Business & Industrial', 1, 1),
(2, 'Car Care', 'car-care', 'car-care', 'Vehicles & Parts', 2, 1),
(3, 'Gardening Products', 'gardening-products', 'gardening', 'Garden & Outdoor', 3, 1),
(4, 'Insect and Pest Control', 'insect-and-pest-control', 'pest-control', 'Garden & Outdoor', 4, 1),
(5, 'Animals & Pet Supplies', 'animals-pet-supplies', 'pet-supplies', 'Animals & pet Supplies', 5, 1),
(6, 'Household Supplies', 'household-supplies', 'household', 'Business & Industrial', 6, 1),
(7, 'Electric Items', 'electric-items', 'electric', 'Tools', 7, 1),
(8, 'Glue and Adhesives', 'glue-and-adhesives', 'glue', 'Tools', 8, 1),
(9, 'All-Purpose Cleaners', 'all-purpose-cleaners', 'cleaners', 'Health & Beauty', 9, 1),
(10, 'Locks & Keys', 'locks-keys', 'locks', 'Business & Industrial', 10, 1),
(11, 'Hand Tool Kits', 'hand-tool-kits', 'hand-tools', 'Tools', 11, 1),
(12, 'Paint Tools', 'paint-tools', 'paint-tools', 'Arts & Entertainment', 12, 1),
(13, 'Baby & Toddler Care', 'baby-toddler', 'baby', 'Baby & Toddler', 13, 0),
(14, 'Arts & Craft Tools', 'arts-entertainment', 'arts', 'Arts & Entertainment', 14, 0),
(15, 'Industrial Safety', 'business-industrial', 'industrial', 'Business & Industrial', 15, 0),
(16, 'Hygiene & Sanitization', 'health-beauty', 'hygiene', 'Health & Beauty', 16, 0);

-- --------------------------------------------------------

--
-- Table structure for table `coupons`
--

CREATE TABLE `coupons` (
  `id` int(10) UNSIGNED NOT NULL,
  `code` varchar(40) NOT NULL,
  `discount_type` enum('percent','fixed') NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `min_order_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `expires_at` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `coupons`
--

INSERT INTO `coupons` (`id`, `code`, `discount_type`, `discount_value`, `min_order_amount`, `is_active`, `expires_at`) VALUES
(1, 'UTILITY10', 'percent', 10.00, 500.00, 0, '2027-12-31'),
(2, 'ZEPTO15', 'percent', 15.00, 400.00, 0, '2027-12-31'),
(3, 'WELCOME50', 'fixed', 50.00, 300.00, 0, '2027-12-31'),
(4, 'UTILIFY100', 'fixed', 100.00, 1200.00, 0, '2027-12-31');

-- --------------------------------------------------------

--
-- Table structure for table `hero_banners`
--

CREATE TABLE `hero_banners` (
  `id` int(10) UNSIGNED NOT NULL,
  `title` varchar(180) NOT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `badge_text` varchar(80) DEFAULT NULL,
  `slide_type` enum('car_kit','promo','image_poster') NOT NULL DEFAULT 'promo',
  `image_url` varchar(255) DEFAULT NULL,
  `bg_gradient` varchar(180) NOT NULL DEFAULT 'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)',
  `cta_text` varchar(60) NOT NULL DEFAULT 'Shop Now',
  `action_type` enum('category','product','tab','own_brand','url') NOT NULL DEFAULT 'tab',
  `action_value` varchar(180) NOT NULL DEFAULT 'featured',
  `product_ids_json` varchar(255) DEFAULT NULL,
  `show_overlay` tinyint(1) NOT NULL DEFAULT 1,
  `display_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hero_banners`
--

INSERT INTO `hero_banners` (`id`, `title`, `subtitle`, `badge_text`, `slide_type`, `image_url`, `bg_gradient`, `cta_text`, `action_type`, `action_value`, `product_ids_json`, `show_overlay`, `display_order`, `is_active`, `created_at`) VALUES
(1, 'Car & Bike Wash Kit', 'এক কাজেই আপনার গাড়ি/বাইক পরিষ্কার', 'CAR & BIKE WASH KIT', 'car_kit', 'assets/img/hero-car-wash.jpg', 'linear-gradient(125deg, #0a3c8c 0%, #0d2235 100%)', 'Wash Kit', 'category', 'car-care', '[10,11,12,15,13,14]', 1, 1, 1, '2026-12-13 18:20:30'),
(2, 'Complete Home Care Cleaning Solutions', 'Clean Ol, Glass Cleaner, Kitchen Degreaser, Marble Cleaner & Dish Wash delivered across Bangladesh.', 'UTILIFY OWN BRAND — ZEPTO', 'promo', NULL, 'linear-gradient(125deg, #0d3b66 0%, #0d9488 100%)', 'Shop Zepto Own Brand', 'own_brand', '1', '[2,15,17]', 1, 2, 1, '2026-12-13 18:20:30'),
(3, 'Heavy-Duty Tools, Ladders & Locks', '21V Cordless Drills, Aluminium A-Frame Ladders, Obround Padlocks & Precision Hand Tool Kits.', 'UTILIFY TOOLS & HARDWARE', 'promo', NULL, 'linear-gradient(125deg, #091826 0%, #243b55 100%)', 'Explore Tools & Hardware', 'category', 'hand-tool-kits', '[22,35,1]', 1, 3, 1, '2026-12-13 18:20:30'),
(5, 'Kata tar (কাঁটাতার) refers to barbed wire used for boundary fencing, security, and agriculture in Bangladesh', 'Kata tar (কাঁটাতার)', 'SPECIAL CAMPAIGN', 'promo', 'assets/img/banners/banner_1797186590_7321aba2.jpg', 'linear-gradient(125deg, #091826 0%, #243b55 100%)', 'Shop Now', 'own_brand', '1', '[1]', 1, 4, 1, '2026-12-13 18:31:59');

-- --------------------------------------------------------

--
-- Table structure for table `login_logs`
--

CREATE TABLE `login_logs` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `role` enum('admin','customer','delivery') NOT NULL,
  `action_type` enum('register','login') NOT NULL DEFAULT 'login',
  `ip_address` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `login_logs`
--

INSERT INTO `login_logs` (`id`, `user_id`, `full_name`, `email`, `phone`, `role`, `action_type`, `ip_address`, `created_at`) VALUES
(5, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:00:23'),
(6, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:10:55'),
(7, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:20:49'),
(8, 33, 'Nayem', 'nayem@gmail.com', '01708904081', 'delivery', 'register', '::1', '2026-12-13 18:25:56'),
(9, 2, 'Ariful Islam', 'customer@utilify.shop', '+880 1711-223344', 'customer', 'login', '::1', '2026-12-13 18:25:56'),
(10, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:25:56'),
(11, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:27:46'),
(12, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:39:29'),
(13, 39, 'Redwan Rafi', 'redwanrafi8659@gmail.com', '01940538340', 'customer', 'register', '::1', '2026-12-13 18:42:45'),
(14, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:46:20'),
(15, 33, 'Nayem', 'nayem@gmail.com', '01708904081', 'delivery', 'login', '::1', '2026-12-13 18:50:21'),
(16, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:58:48'),
(17, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:58:48'),
(18, 2, 'Ariful Islam', 'customer@utilify.shop', '+880 1711-223344', 'customer', 'login', '::1', '2026-12-13 18:58:48'),
(19, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:59:30'),
(20, 1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', 'admin', 'login', '::1', '2026-12-13 18:59:30'),
(21, 2, 'Ariful Islam', 'customer@utilify.shop', '+880 1711-223344', 'customer', 'login', '::1', '2026-12-13 18:59:30');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED DEFAULT NULL,
  `title` varchar(150) NOT NULL,
  `body` varchar(255) NOT NULL,
  `type` enum('order','dispatch','delivery','support','chat') NOT NULL DEFAULT 'order',
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `user_id`, `order_id`, `title`, `body`, `type`, `is_read`, `created_at`) VALUES
(1, 1, 2, 'New Order UM-2026-1002', 'Nusrat Jahan placed a new order (BDT 1,357.80). Ready for rider assignment.', 'order', 0, '2026-12-13 17:45:08'),
(2, 2, 1, 'Order UM-2026-1001 Out for Delivery', 'Kamrul Hasan is on the way! Share OTP 4829 at delivery.', 'delivery', 0, '2026-12-13 17:45:08'),
(3, 4, 1, 'Active Delivery: UM-2026-1001', 'Deliver to Ariful Islam, Dhanmondi. Collect COD BDT 1,475.', 'dispatch', 0, '2026-12-13 17:45:08'),
(4, 1, NULL, 'New Customer Registered', 'Persist Test Customer (+8801700001111 / persist.test.cust@example.com) created a customer account.', 'support', 0, '2026-12-13 18:00:22'),
(6, 1, NULL, 'New Rider Registered (Verify License)', 'Persist Test Rider (+8801700002222) registered with License UTL-RDR-2026-0012. Review & approve in Delivery Riders.', 'support', 0, '2026-12-13 18:00:22'),
(8, 5, 3, 'COD Settled: UM-2026-1003', 'Admin verified COD cash deposit of BDT 809', 'delivery', 0, '2026-12-13 18:02:36'),
(9, 3, 2, 'Rider Assigned for UM-2026-1002', 'Kamrul Hasan (+880 1612-778899) will deliver your order.', 'dispatch', 0, '2026-12-13 18:08:38'),
(10, 4, 2, 'New Delivery Assigned: UM-2026-1002', 'Pick up & deliver to Nusrat Jahan (Flat 4B, Block C, Bashundhara R/A, Dhaka 1229).', 'dispatch', 0, '2026-12-13 18:08:38'),
(11, 3, 2, 'Order UM-2026-1002: Delivered', 'Your order status is now Delivered.', 'order', 0, '2026-12-13 18:08:45'),
(12, 4, 2, 'Order UM-2026-1002: Delivered', 'Admin updated order to Delivered.', 'dispatch', 0, '2026-12-13 18:08:45'),
(13, 2, 1, 'Order UM-2026-1001: Cancelled', 'Your order status is now Cancelled.', 'order', 0, '2026-12-13 18:09:03'),
(14, 4, 1, 'Order UM-2026-1001: Cancelled', 'Admin updated order to Cancelled.', 'dispatch', 0, '2026-12-13 18:09:03'),
(15, 1, NULL, 'New Rider Registered (Verify License)', 'Nayem (01708904081) registered with License UTL-RDR-2026-0033. Review & approve in Delivery Riders.', 'support', 0, '2026-12-13 18:25:56'),
(16, 33, NULL, 'Company License UTL-RDR-2026-0033 Issued (Pending Approval)', 'Admin will verify your NID/Driving License shortly so you can receive parcel assignments.', 'support', 0, '2026-12-13 18:25:56'),
(17, 2, 4, 'Order UM-2026-3263 Confirmed', 'We received your order of BDT 2,420. Admin will assign a rider shortly.', 'order', 0, '2026-12-13 18:25:56'),
(18, 1, 4, 'New Order UM-2026-3263', 'Ariful Islam (Dhaka) placed an order of BDT 2,420.', 'order', 0, '2026-12-13 18:25:56'),
(19, 33, NULL, 'Company License Status: VERIFIED', 'Admin updated your Official Utilify Company Delivery License status to VERIFIED.', 'support', 0, '2026-12-13 18:28:23'),
(20, 1, NULL, 'New Customer Registered', 'Redwan Rafi (01940538340 / redwanrafi8659@gmail.com) created a customer account.', 'support', 0, '2026-12-13 18:42:45'),
(21, 39, NULL, 'Welcome to Utilify!', 'Use code WELCOME50 for BDT 50 off your first order.', 'order', 0, '2026-12-13 18:42:45'),
(22, 39, 5, 'Order UM-2026-8742 Confirmed', 'We received your order of BDT 12,969. Admin will assign a rider shortly.', 'order', 0, '2026-12-13 18:44:50'),
(23, 1, 5, 'New Order UM-2026-8742', 'Redwan Rafi (Dhaka) placed an order of BDT 12,969.', 'order', 0, '2026-12-13 18:44:50'),
(24, 39, 5, 'Rider Assigned for UM-2026-8742', 'Nayem (01708904081) will deliver your order.', 'dispatch', 0, '2026-12-13 18:46:55'),
(25, 33, 5, 'New Delivery Assigned: UM-2026-8742', 'Pick up & deliver to Redwan Rafi (Bashundhara).', 'dispatch', 0, '2026-12-13 18:46:55'),
(26, 39, 5, 'Order UM-2026-8742: Assigned', 'Your order status is now Assigned.', 'order', 0, '2026-12-13 18:47:15'),
(27, 33, 5, 'Order UM-2026-8742: Assigned', 'Admin updated order to Assigned.', 'dispatch', 0, '2026-12-13 18:47:15'),
(28, 39, 5, 'Order UM-2026-8742: Out For Delivery', 'Your order status is now Out For Delivery.', 'order', 0, '2026-12-13 18:47:21'),
(29, 33, 5, 'Order UM-2026-8742: Out For Delivery', 'Admin updated order to Out For Delivery.', 'dispatch', 0, '2026-12-13 18:47:21'),
(30, 5, NULL, 'Company License Status: SUSPENDED', 'Admin updated your Official Utilify Company Delivery License status to SUSPENDED.', 'support', 0, '2026-12-13 18:49:16'),
(31, 4, NULL, 'Company License Status: SUSPENDED', 'Admin updated your Official Utilify Company Delivery License status to SUSPENDED.', 'support', 0, '2026-12-13 18:49:18'),
(32, 39, 5, 'Delivered: UM-2026-8742', 'Your order was delivered by Nayem. Thank you for shopping with Utilify!', 'delivery', 0, '2026-12-13 18:50:40'),
(33, 1, 5, 'Delivered: UM-2026-8742', 'Nayem completed UM-2026-8742. COD Collected: BDT 12,969', 'delivery', 0, '2026-12-13 18:50:40');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_code` varchar(30) NOT NULL,
  `customer_id` int(10) UNSIGNED NOT NULL,
  `delivery_man_id` int(10) UNSIGNED DEFAULT NULL,
  `customer_name` varchar(120) NOT NULL,
  `customer_phone` varchar(30) NOT NULL,
  `delivery_city` varchar(60) NOT NULL DEFAULT 'Dhaka',
  `delivery_address` text NOT NULL,
  `order_notes` text DEFAULT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `delivery_fee` decimal(10,2) NOT NULL DEFAULT 60.00,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `coupon_code` varchar(40) DEFAULT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `payment_method` enum('COD','bKash','Nagad','Card') NOT NULL DEFAULT 'COD',
  `payment_status` enum('unpaid','paid','cod_collected','settled') NOT NULL DEFAULT 'unpaid',
  `status` enum('pending','confirmed','packed','assigned','picked_up','out_for_delivery','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `delivery_otp` varchar(6) NOT NULL,
  `cod_collected_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `rider_commission` decimal(10,2) NOT NULL DEFAULT 60.00,
  `assigned_at` datetime DEFAULT NULL,
  `picked_up_at` datetime DEFAULT NULL,
  `out_for_delivery_at` datetime DEFAULT NULL,
  `delivered_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `order_code`, `customer_id`, `delivery_man_id`, `customer_name`, `customer_phone`, `delivery_city`, `delivery_address`, `order_notes`, `subtotal`, `delivery_fee`, `discount_amount`, `coupon_code`, `total_amount`, `payment_method`, `payment_status`, `status`, `delivery_otp`, `cod_collected_amount`, `rider_commission`, `assigned_at`, `picked_up_at`, `out_for_delivery_at`, `delivered_at`, `created_at`, `updated_at`) VALUES
(1, 'UM-2026-1001', 2, 4, 'Ariful Islam', '+880 1711-223344', 'Dhaka', 'House 24, Road 7, Dhanmondi, Dhaka 1205', 'Call before reaching the main gate.', 1415.00, 60.00, 0.00, NULL, 1475.00, 'COD', 'unpaid', 'cancelled', '4829', 0.00, 60.00, '2026-12-13 21:45:08', '2026-12-13 22:45:08', '2026-12-13 23:20:08', NULL, '2026-12-13 17:45:08', '2026-12-13 18:09:03'),
(2, 'UM-2026-1002', 3, 4, 'Nusrat Jahan', '+880 1819-445566', 'Dhaka', 'Flat 4B, Block C, Bashundhara R/A, Dhaka 1229', 'Deliver afternoon please.', 1442.00, 60.00, 144.20, 'UTILITY10', 1357.80, 'bKash', 'paid', 'delivered', '7315', 0.00, 60.00, '2026-12-14 00:08:38', NULL, NULL, NULL, '2026-12-13 17:45:08', '2026-12-13 18:08:45'),
(3, 'UM-2026-1003', 2, 5, 'Ariful Islam', '+880 1711-223344', 'Dhaka', 'House 24, Road 7, Dhanmondi, Dhaka 1205', 'Leave with security if unavailable.', 749.00, 60.00, 0.00, NULL, 809.00, 'COD', 'settled', 'delivered', '9042', 809.00, 60.00, '2026-12-12 23:45:08', '2026-12-13 01:45:08', '2026-12-13 03:45:08', '2026-12-13 04:45:08', '2026-12-13 17:45:08', '2026-12-13 18:02:36'),
(5, 'UM-2026-8742', 39, 33, 'Redwan Rafi', '01940538340', 'Dhaka', 'Bashundhara', '', 12969.00, 0.00, 0.00, NULL, 12969.00, 'COD', 'cod_collected', 'delivered', '1374', 12969.00, 60.00, '2026-12-14 00:46:55', NULL, NULL, '2026-12-14 00:50:40', '2026-12-13 18:44:50', '2026-12-13 18:50:40');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `product_name` varchar(180) NOT NULL,
  `variant` varchar(80) DEFAULT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `quantity` int(11) NOT NULL,
  `line_total` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `variant`, `unit_price`, `quantity`, `line_total`) VALUES
(1, 1, 9, 'Car & Bike Wash Kit (6-in-1 Combo)', 'Standard 6-in-1 Kit', 1250.00, 1, 1250.00),
(2, 1, 2, 'Clean Ol', '500 ml', 165.00, 1, 165.00),
(3, 2, 1, 'Pad Lock Obround', '60mm Standard', 532.00, 1, 532.00),
(4, 2, 4, 'Axe with Fibre Glass Handle', '800g Heavy', 910.00, 1, 910.00),
(5, 3, 5, 'Pruning Shear', '', 308.00, 1, 308.00),
(6, 3, 8, 'Water Spray', '', 322.00, 1, 322.00),
(7, 3, 3, 'Precision Screwdriver Set', '6-Piece Case', 119.00, 1, 119.00),
(9, 5, 2, 'Clean Ol', '5 Litre Can', 1180.00, 1, 1180.00),
(10, 5, 6, 'Furniture Knob', '', 114.00, 1, 114.00),
(11, 5, 14, 'Silicone Glass Wiper Squeegee', '', 220.00, 2, 440.00),
(12, 5, 23, 'Utilify Telescopic Extension Ladder 12.5ft', '16.5 ft (5.0m)', 10800.00, 1, 10800.00),
(13, 5, 42, 'Utilify Pro Paint Brush Set (3-Pack)', '', 435.00, 1, 435.00);

-- --------------------------------------------------------

--
-- Table structure for table `order_messages`
--

CREATE TABLE `order_messages` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `sender_id` int(10) UNSIGNED NOT NULL,
  `sender_role` enum('admin','customer','delivery','system') NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_messages`
--

INSERT INTO `order_messages` (`id`, `order_id`, `sender_id`, `sender_role`, `message`, `created_at`) VALUES
(1, 1, 2, 'customer', 'Please ask the rider to call when near Road 7 corner.', '2026-12-13 17:45:08'),
(2, 1, 1, 'admin', 'Noted! Assigned Kamrul Hasan (Bike) to deliver within 45 minutes.', '2026-12-13 17:45:08'),
(3, 1, 4, 'delivery', 'Assalamu Alaikum! I am crossing Science Lab now, reaching in 10 mins. Please keep OTP 4829 ready.', '2026-12-13 17:45:08'),
(4, 2, 3, 'customer', 'Paid via bKash, please confirm and assign a rider for Bashundhara.', '2026-12-13 17:45:08'),
(5, 2, 1, 'admin', 'Dispatched! Delivery Rider Kamrul Hasan (+880 1612-778899) has been assigned to your order.', '2026-12-13 18:08:38'),
(7, 5, 39, 'customer', 'Order UM-2026-8742 placed! Delivery to Bashundhara (Dhaka).', '2026-12-13 18:44:50'),
(8, 5, 1, 'admin', 'Dispatched! Delivery Rider Nayem (01708904081) has been assigned to your order.', '2026-12-13 18:46:55'),
(9, 5, 33, 'delivery', 'Order delivered & verified with OTP! Thank you for shopping with Utilify.', '2026-12-13 18:50:40');

-- --------------------------------------------------------

--
-- Table structure for table `order_timeline`
--

CREATE TABLE `order_timeline` (
  `id` int(10) UNSIGNED NOT NULL,
  `order_id` int(10) UNSIGNED NOT NULL,
  `status` varchar(40) NOT NULL,
  `actor_name` varchar(120) NOT NULL,
  `actor_role` enum('admin','customer','delivery','system') NOT NULL,
  `note` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_timeline`
--

INSERT INTO `order_timeline` (`id`, `order_id`, `status`, `actor_name`, `actor_role`, `note`, `created_at`) VALUES
(1, 1, 'pending', 'Ariful Islam', 'customer', 'Order placed via Utilify Storefront (COD).', '2026-12-13 17:45:08'),
(2, 1, 'confirmed', 'Utilify Admin', 'admin', 'Order verified & packed at Dhaka warehouse.', '2026-12-13 17:45:08'),
(3, 1, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Delivery Rider Kamrul Hasan.', '2026-12-13 17:45:08'),
(4, 1, 'picked_up', 'Kamrul Hasan', 'delivery', 'Parcel picked up from warehouse.', '2026-12-13 17:45:08'),
(5, 1, 'out_for_delivery', 'Kamrul Hasan', 'delivery', 'Rider is on the way to Dhanmondi. Delivery OTP sent to customer.', '2026-12-13 17:45:08'),
(6, 2, 'pending', 'Nusrat Jahan', 'customer', 'Order placed and paid via bKash. Waiting for Admin confirmation.', '2026-12-13 17:45:08'),
(7, 3, 'pending', 'Ariful Islam', 'customer', 'Order placed (COD).', '2026-12-13 17:45:08'),
(8, 3, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Shakib Mia.', '2026-12-13 17:45:08'),
(9, 3, 'delivered', 'Shakib Mia', 'delivery', 'Delivered with OTP verification. COD BDT 809 collected.', '2026-12-13 17:45:08'),
(10, 3, 'settled', 'Utilify Admin', 'admin', 'COD cash BDT 809 settled with Utilify accounts.', '2026-12-13 18:02:36'),
(11, 2, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Kamrul Hasan (+880 1612-778899, Motorbike (DH-LA-4412)).', '2026-12-13 18:08:38'),
(12, 2, 'delivered', 'Utilify Admin', 'admin', 'Admin updated order status to Delivered.', '2026-12-13 18:08:45'),
(13, 1, 'cancelled', 'Utilify Admin', 'admin', 'Admin updated order status to Cancelled.', '2026-12-13 18:09:03'),
(15, 5, 'pending', 'Redwan Rafi', 'customer', 'Order UM-2026-8742 placed via COD (BDT 12,969).', '2026-12-13 18:44:50'),
(16, 5, 'assigned', 'Utilify Admin', 'admin', 'Assigned to Nayem (01708904081, bike).', '2026-12-13 18:46:55'),
(17, 5, 'assigned', 'Utilify Admin', 'admin', 'Admin updated order status to Assigned.', '2026-12-13 18:47:15'),
(18, 5, 'out_for_delivery', 'Utilify Admin', 'admin', 'Admin updated order status to Out For Delivery.', '2026-12-13 18:47:21'),
(19, 5, 'delivered', 'Nayem', 'delivery', 'Delivered with OTP verification. COD BDT 12,969 collected.', '2026-12-13 18:50:40');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(10) UNSIGNED NOT NULL,
  `category_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(180) NOT NULL,
  `slug` varchar(180) NOT NULL,
  `sku` varchar(60) NOT NULL,
  `brand` varchar(80) NOT NULL DEFAULT 'Trading',
  `is_own_brand` tinyint(1) NOT NULL DEFAULT 0,
  `price` decimal(10,2) NOT NULL,
  `original_price` decimal(10,2) DEFAULT NULL,
  `stock` int(11) NOT NULL DEFAULT 50,
  `unit` varchar(40) NOT NULL DEFAULT 'pcs',
  `short_description` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `variants_json` text DEFAULT NULL,
  `card_style` enum('direct','view') NOT NULL DEFAULT 'direct',
  `image_url` varchar(255) NOT NULL,
  `badge_text` varchar(40) DEFAULT NULL,
  `is_top_sale` tinyint(1) NOT NULL DEFAULT 0,
  `is_new_arrival` tinyint(1) NOT NULL DEFAULT 0,
  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
  `rating_avg` decimal(3,2) NOT NULL DEFAULT 4.80,
  `sales_count` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `sku`, `brand`, `is_own_brand`, `price`, `original_price`, `stock`, `unit`, `short_description`, `description`, `variants_json`, `card_style`, `image_url`, `badge_text`, `is_top_sale`, `is_new_arrival`, `is_featured`, `rating_avg`, `sales_count`, `is_active`, `created_at`) VALUES
(1, 10, 'Pad Lock Obround', 'pad-lock-obround', 'UM-LCK-001', 'Trading', 0, 532.00, 620.00, 48, 'pcs', 'Heavy-duty brushed stainless steel obround padlock with 4 precision keys.', 'Built with hardened anti-cut shackle and brass cylinder core. Ideal for main gates, shutters, godowns, and lockers. Includes 4 computer-cut keys.', '[{\"label\":\"60mm Standard\",\"price\":532,\"original_price\":620},{\"label\":\"70mm Heavy Duty\",\"price\":690,\"original_price\":790}]', 'view', 'assets/img/products/pad-lock-obround.jpg', NULL, 1, 0, 1, 4.90, 342, 1, '2026-12-13 17:45:08'),
(2, 9, 'Clean Ol', 'clean-ol', 'UM-ZPT-001', 'Zepto', 1, 165.00, 195.00, 119, 'bottle', 'Zepto Clean Ol powerful multi-surface & toilet disinfecting liquid.', 'Utilify Zepto Own Brand formula engineered for deep stain removal, 99.9% germ protection, and lasting fresh fragrance across tiles, porcelain, and floors.', '[{\"label\":\"500 ml\",\"price\":165,\"original_price\":195},{\"label\":\"1 Litre\",\"price\":295,\"original_price\":345},{\"label\":\"5 Litre Can\",\"price\":1180,\"original_price\":1390}]', 'view', 'assets/img/products/clean-ol.jpg', 'OWN BRAND', 1, 0, 1, 4.90, 519, 1, '2026-12-13 17:45:08'),
(3, 11, 'Precision Screwdriver Set', 'precision-screwdriver-set', 'UM-TLS-001', 'Trading', 0, 119.00, 150.00, 95, 'set', '6-piece magnetic precision screwdriver set in compact hard organizer case.', 'Chrome-vanadium steel shafts with anti-slip yellow & black ergonomic grip handles. Essential for electronics, watches, eyeglasses, laptops, and appliances.', '[{\"label\":\"6-Piece Case\",\"price\":119,\"original_price\":150},{\"label\":\"12-Piece Pro\",\"price\":245,\"original_price\":295}]', 'view', 'assets/img/products/precision-screwdriver-set.jpg', NULL, 1, 0, 0, 4.80, 410, 1, '2026-12-13 17:45:08'),
(4, 11, 'Axe with Fibre Glass Handle', 'axe-fibre-glass-handle', 'UM-TLS-002', 'Trading', 0, 910.00, 1050.00, 32, 'pcs', 'Drop-forged carbon steel axe with shock-absorbing orange fiberglass grip.', 'Heat-treated blade edge with anti-slip TPR rubber overmold on unbreakable fiberglass shaft. Built for gardening, camping, and heavy wood splitting.', '[{\"label\":\"600g Compact\",\"price\":910,\"original_price\":1050},{\"label\":\"800g Heavy\",\"price\":1190,\"original_price\":1380}]', 'view', 'assets/img/products/axe-fibreglass.jpg', NULL, 1, 0, 1, 4.90, 189, 1, '2026-12-13 17:45:08'),
(5, 3, 'Pruning Shear', 'pruning-shear', 'UM-GRD-001', 'Trading', 0, 308.00, 360.00, 64, 'pcs', 'Sharp high-carbon steel bypass pruning secateur with ergonomic lock.', 'Cleanly trims rose stems, bonsai branches, and garden shrubs up to 20mm thick without crushing plant tissue. Features safety thumb lock and spring return.', NULL, 'direct', 'assets/img/products/pruning-shear.jpg', NULL, 1, 0, 0, 4.80, 276, 1, '2026-12-13 17:45:08'),
(6, 6, 'Furniture Knob', 'furniture-knob', 'UM-HSD-001', 'Trading', 0, 114.00, 140.00, 149, 'pcs', 'Brushed stainless satin nickel round cabinet & drawer furniture knob.', 'Solid zinc-stainless alloy mushroom pull knob with mounting screw included. Rust-resistant satin finish upgrades kitchen cabinets, wardrobes, and drawers.', NULL, 'direct', 'assets/img/products/furniture-knob.jpg', NULL, 1, 0, 0, 4.70, 316, 1, '2026-12-13 17:45:08'),
(7, 6, 'Zinc Alloy Bibb Cock', 'zinc-alloy-bibb-cock', 'UM-HSD-002', 'Trading', 0, 203.00, 245.00, 72, 'pcs', 'Chrome-plated zinc alloy quarter-turn bibb cock water tap with red lever.', 'Leak-proof brass ceramic disc cartridge with threaded hose nozzle outlet. Ideal for balconies, washing machines, gardens, and utility sinks.', NULL, 'direct', 'assets/img/products/zinc-bibb-cock.jpg', NULL, 1, 0, 0, 4.80, 260, 1, '2026-12-13 17:45:08'),
(8, 3, 'Water Spray', 'water-spray', 'UM-GRD-002', 'Trading', 0, 322.00, 380.00, 80, 'pcs', '7-pattern ergonomic garden & car wash trigger water spray nozzle gun.', 'Rotating head offers jet, mist, shower, cone, flat, center, and full spray modes with rubberized non-slip comfort grip and lock clip.', NULL, 'direct', 'assets/img/products/water-spray.jpg', NULL, 1, 0, 1, 4.90, 298, 1, '2026-12-13 17:45:08'),
(9, 2, 'Car & Bike Wash Kit (6-in-1 Combo)', 'car-bike-wash-kit-combo', 'UM-CAR-001', 'Zepto', 1, 1250.00, 1590.00, 41, 'kit', 'Complete 6-piece kit: Gel Shampoo, Spray Nozzle, Towels, Glass Cleaner, Connector & Wiper.', 'All-in-one Utilify signature automotive care bundle featured in our campaign. Includes Zepto Gel Shampoo, Brass Spray Nozzle, Microfiber Towels, Glass Cleaner, Quick Connector, and Silicone Glass Wiper.', '[{\"label\":\"Standard 6-in-1 Kit (500ml)\",\"price\":1250,\"original_price\":1590},{\"label\":\"Pro Kit + 1L Gel Shampoo\",\"price\":1590,\"original_price\":1950}]', 'view', 'assets/img/products/car-gel-shampoo.jpg', 'OWN BRAND', 1, 1, 1, 5.00, 245, 1, '2026-12-13 17:45:08'),
(10, 2, 'Car & Bike Gel Shampoo', 'car-bike-gel-shampoo', 'UM-CAR-002', 'Zepto', 1, 350.00, 410.00, 90, '500ml', 'pH-neutral high-foam car & motorbike wash gel shampoo with wax shine.', 'Rich lubricating suds lift road grime safely without stripping ceramic wax or clear coat. Leaves a deep mirror gloss.', NULL, 'direct', 'assets/img/products/car-gel-shampoo.jpg', 'OWN BRAND', 1, 1, 1, 4.90, 210, 1, '2026-12-13 17:45:08'),
(11, 2, 'High-Pressure Brass Spray Nozzle', 'high-pressure-spray-nozzle', 'UM-CAR-003', 'Trading', 0, 420.00, 490.00, 55, 'pcs', 'Adjustable solid brass jet spray gun for high-pressure car & bike rinsing.', 'Heavy metal trigger grip blasts stubborn mud off wheel arches and undercarriages with adjustable fan-to-pinpoint spray.', NULL, 'direct', 'assets/img/products/spray-nozzle.jpg', NULL, 0, 1, 1, 4.80, 165, 1, '2026-12-13 17:45:08'),
(12, 2, 'Micro Fiber Towel (Pack of 4)', 'micro-fiber-towel-pack', 'UM-CAR-004', 'Trading', 0, 280.00, 340.00, 110, 'pack', 'Ultra-plush 400 GSM scratch-free microfiber drying & buffing cloths.', 'Lint-free and super absorbent towels ideal for car paintwork, chrome trim, screens, and home glass polishing.', NULL, 'direct', 'assets/img/products/micro-fiber-towel.jpg', NULL, 1, 0, 0, 4.90, 320, 1, '2026-12-13 17:45:08'),
(13, 2, 'Quick Hose Connector', 'quick-hose-connector', 'UM-CAR-005', 'Trading', 0, 140.00, 175.00, 130, 'pcs', 'Universal leak-proof snap hose tap adapter with stainless screw clamp.', 'Fits standard 1/2\" and 3/4\" outdoor faucets securely in seconds without dripping.', NULL, 'direct', 'assets/img/products/quick-connector.jpg', NULL, 0, 1, 0, 4.70, 195, 1, '2026-12-13 17:45:08'),
(14, 2, 'Silicone Glass Wiper Squeegee', 'glass-wiper-squeegee', 'UM-CAR-006', 'Trading', 0, 220.00, 260.00, 83, 'pcs', 'Streak-free soft silicone windshield & window glass wiper blade.', 'Ergonomic handle and flexible edge wipe away water droplets from windshields, mirrors, and shower glass in one pass.', NULL, 'direct', 'assets/img/products/glass-wiper.jpg', NULL, 0, 1, 0, 4.80, 154, 1, '2026-12-13 17:45:08'),
(15, 9, 'Zepto Glass Cleaner', 'zepto-glass-cleaner', 'UM-ZPT-002', 'Zepto', 1, 135.00, 160.00, 140, '500ml', 'Ammonia-free sparkling streak-free glass & mirror spray cleaner.', 'Cuts through fingerprints, haze, and road dust on windows, windshields, glass tables, and display showcases.', NULL, 'direct', 'assets/img/products/glass-cleaner.jpg', 'OWN BRAND', 1, 0, 1, 4.90, 380, 1, '2026-12-13 17:45:08'),
(16, 9, 'Zepto Liquid Dish Wash', 'zepto-liquid-dish-wash', 'UM-ZPT-003', 'Zepto', 1, 155.00, 185.00, 160, '500ml', 'Concentrated lime-power grease-cutting liquid dishwashing gel.', 'Tough on burnt oil and masala stains while remaining gentle on hands. One drop cleans an entire sink of cookware.', NULL, 'direct', 'assets/img/products/dish-wash.jpg', 'OWN BRAND', 1, 0, 0, 4.80, 290, 1, '2026-12-13 17:45:08'),
(17, 9, 'Zepto Kitchen Degreaser', 'zepto-kitchen-degreaser', 'UM-ZPT-004', 'Zepto', 1, 180.00, 215.00, 95, '500ml', 'Heavy-duty chimney, stove, and kitchen tile oil-grease remover spray.', 'Fast-acting alkaline foam dissolves stubborn baked-on cooking oil on gas hobs, exhaust hoods, and countertops.', NULL, 'direct', 'assets/img/products/kitchen-degreaser.jpg', 'OWN BRAND', 0, 1, 1, 4.90, 215, 1, '2026-12-13 17:45:08'),
(18, 9, 'Zepto Multi-Surface Cleaner', 'zepto-multi-surface-cleaner', 'UM-ZPT-005', 'Zepto', 1, 145.00, 175.00, 115, '500ml', 'Antibacterial everyday disinfectant spray for desks, appliances, and tiles.', 'Safe quick-dry formula eliminates odors and surface bacteria across granite, laminate, steel, and painted surfaces.', NULL, 'direct', 'assets/img/products/multi-surface-cleaner.jpg', 'OWN BRAND', 0, 1, 0, 4.80, 198, 1, '2026-12-13 17:45:08'),
(19, 9, 'Zepto Marble Cleaner', 'zepto-marble-cleaner', 'UM-ZPT-006', 'Zepto', 1, 500.00, 580.00, 65, '1L', 'pH-balanced stone-safe cleaner & gloss restorer for marble and granite.', 'Preserves natural marble seal while removing dullness, tea rings, and water marks without acid etching.', '[{\"label\":\"1 Litre\",\"price\":500,\"original_price\":580},{\"label\":\"2 Litre\",\"price\":920,\"original_price\":1080}]', 'view', 'assets/img/products/marble-cleaner.jpg', 'OWN BRAND', 0, 0, 1, 4.90, 134, 1, '2026-12-13 17:45:08'),
(20, 9, 'Zepto Limescale Remover', 'zepto-limescale-remover', 'UM-ZPT-007', 'Zepto', 1, 200.00, 240.00, 88, '500ml', 'Descaling spray for bathroom taps, showerheads, tiles, and hard-water stains.', 'Rapidly dissolves calcium deposits and soap scum on chrome fittings and ceramic basins, restoring showroom shine.', NULL, 'direct', 'assets/img/products/limescale-remover.jpg', 'OWN BRAND', 0, 1, 0, 4.80, 176, 1, '2026-12-13 17:45:08'),
(21, 9, 'Zepto Furniture Cleaner', 'zepto-furniture-cleaner', 'UM-ZPT-008', 'Zepto', 1, 145.00, 175.00, 92, '500ml', 'Dust-repellent wood conditioner & polish spray for teak, veneer, and MDF.', 'Nourishes wooden doors, dining tables, and office desks with an anti-static satin shield.', NULL, 'direct', 'assets/img/products/furniture-cleaner.jpg', 'OWN BRAND', 0, 0, 0, 4.70, 140, 1, '2026-12-13 17:45:08'),
(22, 1, 'Utilify 5-Step Aluminium A-Frame Ladder', 'hmbr-5-step-aluminium-ladder', 'UM-LDR-001', 'Utilify', 1, 4850.00, 5400.00, 18, 'pcs', 'Lightweight aircraft-grade anodized aluminium 5-step folding ladder with tool tray.', 'Rated up to 150 kg load capacity with anti-skid ribbed steps, rubber feet, and built-in top utility tray for paint cans and screwdrivers.', '[{\"label\":\"4 Step (4.5 ft)\",\"price\":4250,\"original_price\":4800},{\"label\":\"5 Step (5.5 ft)\",\"price\":4850,\"original_price\":5400},{\"label\":\"6 Step (6.5 ft)\",\"price\":5650,\"original_price\":6300}]', 'view', 'assets/img/products/ladder-a-frame.jpg', 'OWN BRAND', 1, 0, 1, 4.90, 148, 1, '2026-12-13 17:45:08'),
(23, 1, 'Utilify Telescopic Extension Ladder 12.5ft', 'hmbr-telescopic-extension-ladder', 'UM-LDR-002', 'Utilify', 1, 8200.00, 9100.00, 11, 'pcs', 'Compact collapsible aluminium extension ladder extends up to 3.8 meters.', 'Individual spring-loaded locking latches on every rung allow safe height adjustment; folds down cleanly to fit in a car trunk.', '[{\"label\":\"10.5 ft (3.2m)\",\"price\":6950,\"original_price\":7800},{\"label\":\"12.5 ft (3.8m)\",\"price\":8200,\"original_price\":9100},{\"label\":\"16.5 ft (5.0m)\",\"price\":10800,\"original_price\":12200}]', 'view', 'assets/img/products/ladder-telescopic.jpg', 'OWN BRAND', 0, 1, 1, 4.90, 87, 1, '2026-12-13 17:45:08'),
(24, 1, 'Foldable 3-Step Steel Stool Ladder', 'foldable-3-step-stool-ladder', 'UM-LDR-003', 'Trading', 0, 2650.00, 3000.00, 25, 'pcs', 'Wide anti-slip platform 3-step folding household kitchen & library ladder.', 'Powder-coated tubular steel frame with cushioned handrail and ultra-slim fold profile for closet storage.', NULL, 'direct', 'assets/img/products/ladder-step-stool.jpg', NULL, 0, 1, 0, 4.80, 112, 1, '2026-12-13 17:45:08'),
(25, 6, 'Spin Mop & Stainless Bucket Set', 'spin-mop-bucket-set', 'UM-HSD-003', 'Utilify', 1, 1450.00, 1750.00, 42, 'set', '360-degree stainless steel wringer spin mop with dual microfiber heads.', 'Hands-free self-wringing spinner basket with telescopic handle and drainage plug makes floor mopping effortless.', '[{\"label\":\"Standard 2-Head\",\"price\":1450,\"original_price\":1750},{\"label\":\"Deluxe 4-Head\",\"price\":1790,\"original_price\":2150}]', 'view', 'assets/img/products/spin-mop.jpg', 'OWN BRAND', 1, 1, 1, 4.90, 230, 1, '2026-12-13 17:45:08'),
(26, 6, 'Steel Wire Brush', 'steel-wire-brush', 'UM-HSD-004', 'Trading', 0, 228.00, 270.00, 75, 'pcs', 'Heavy-duty curved wood-handle crimped steel wire brush for rust & grill cleaning.', 'Dense high-tensile steel bristles remove weld slag, flaking paint, rust, and stubborn outdoor moss effortlessly.', NULL, 'direct', 'assets/img/products/wire-brush.jpg', NULL, 0, 0, 0, 4.70, 118, 1, '2026-12-13 17:45:08'),
(27, 6, 'Door Seal Acoustic Weather Strip 5M', 'door-seal-strip-5m', 'UM-HSD-005', 'Trading', 0, 294.00, 350.00, 90, 'roll', 'Self-adhesive silicone weatherproof door & window bottom draft stopper.', 'Blocks dust, AC air leakage, insects, and street noise. Easy peel-and-stick installation for wood, glass, or aluminium doors.', NULL, 'direct', 'assets/img/products/wire-brush.jpg', NULL, 0, 1, 0, 4.80, 164, 1, '2026-12-13 17:45:08'),
(28, 10, 'Tower Bolt 8 Inch (Antique Copper)', 'tower-bolt-8-inch-ac', 'UM-LCK-002', 'Trading', 0, 120.00, 145.00, 200, 'pcs', 'Solid heavy antique copper barrel slide tower bolt with matching screws.', 'Smooth sliding pin mechanism for wooden main doors, bedroom doors, and balcony gates.', NULL, 'direct', 'assets/img/products/tower-bolt.jpg', NULL, 0, 0, 0, 4.80, 305, 1, '2026-12-13 17:45:08'),
(29, 10, 'Chain Lock 020-150 Security', 'chain-lock-020-150', 'UM-LCK-003', 'Trading', 0, 666.00, 760.00, 44, 'pcs', '150cm hardened square-link steel bike & gate chain lock with protective sleeve.', 'Nylon sleeve prevents scratches on motorbike alloys while hardened steel links resist bolt cutters.', NULL, 'direct', 'assets/img/products/chain-lock.jpg', NULL, 1, 0, 0, 4.90, 175, 1, '2026-12-13 17:45:08'),
(30, 10, 'Mortise Lock (Big Size Stainless)', 'mortise-lock-big-size', 'UM-LCK-004', 'Utilify', 1, 1043.00, 1250.00, 35, 'set', 'Complete brushed stainless steel mortise lock body, lever handles & brass cylinder.', 'Heavy-duty reversible latch & 3-bolt deadbolt with 3 brass dimple keys for residential and office entrance doors.', '[{\"label\":\"SS Satin\",\"price\":1043,\"original_price\":1250},{\"label\":\"Antique Brass Pro\",\"price\":1290,\"original_price\":1490}]', 'view', 'assets/img/products/mortise-lock.jpg', 'OWN BRAND', 0, 0, 1, 4.90, 142, 1, '2026-12-13 17:45:08'),
(31, 10, 'Handle Lock 8932 AC', 'handle-lock-8932-ac', 'UM-LCK-005', 'Trading', 0, 1960.00, 2290.00, 22, 'set', 'Luxury antique brass architectural main door lever lock set.', 'Precision-cast handle with quiet latch return spring and high-security euro cylinder.', '[{\"label\":\"Antique Copper\",\"price\":1960,\"original_price\":2290},{\"label\":\"Matte Black Premium\",\"price\":2190,\"original_price\":2550}]', 'view', 'assets/img/products/handle-lock.jpg', NULL, 0, 1, 1, 4.90, 78, 1, '2026-12-13 17:45:08'),
(32, 11, 'Multi-Function Combination Plier 8\"', 'combination-plier-8', 'UM-TLS-003', 'Utilify', 1, 672.00, 780.00, 68, 'pcs', 'Forged CR-V steel 8-inch electrician & mechanic combination plier.', 'Induction-hardened cutting edges cleanly slice copper & steel wire; insulated two-tone grip.', NULL, 'direct', 'assets/img/products/combination-plier.jpg', 'OWN BRAND', 0, 0, 1, 4.80, 224, 1, '2026-12-13 17:45:08'),
(33, 11, 'Measuring Tape 5M Rubberized', 'measuring-tape-5m', 'UM-TLS-004', 'Trading', 0, 203.00, 250.00, 135, 'pcs', '5-meter x 19mm shockproof nylon-coated steel measuring tape with dual scale.', 'Clear metric & imperial markings with magnetic end hook and smooth thumb lock.', NULL, 'direct', 'assets/img/products/measuring-tape.jpg', NULL, 0, 0, 0, 4.80, 310, 1, '2026-12-13 17:45:08'),
(34, 11, 'Heavy Duty Claw Hammer 16oz', 'heavy-duty-claw-hammer', 'UM-TLS-005', 'Utilify', 1, 485.00, 560.00, 54, 'pcs', '16oz forged steel claw hammer with vibration-damping fiberglass handle.', 'Balanced head for driving framing nails and curved claw for effortless nail pulling.', NULL, 'direct', 'assets/img/products/claw-hammer.jpg', 'OWN BRAND', 0, 1, 0, 4.90, 168, 1, '2026-12-13 17:45:08'),
(35, 7, 'Cordless Electric Drill 21V Li-Ion', 'cordless-electric-drill-21v', 'UM-ELC-001', 'Utilify', 1, 3450.00, 4100.00, 24, 'kit', '21V brushless cordless drill driver with 2 batteries, charger & 18+1 torque clutch.', '2-speed variable transmission (0-1450 RPM) with LED work light and keyless 10mm chuck for wood, metal, and masonry.', '[{\"label\":\"Single Battery Kit\",\"price\":3450,\"original_price\":4100},{\"label\":\"Dual Battery + 24pc Case\",\"price\":4490,\"original_price\":5200}]', 'view', 'assets/img/products/cordless-drill.jpg', 'OWN BRAND', 1, 1, 1, 4.90, 195, 1, '2026-12-13 17:45:08'),
(36, 7, 'Digital Clamp Multimeter Tester', 'digital-clamp-multimeter', 'UM-ELC-002', 'Trading', 0, 1150.00, 1380.00, 38, 'pcs', 'Auto-ranging AC/DC voltage, clamp current, resistance & continuity meter.', 'Backlit LCD display with NCV non-contact voltage detector and test leads included.', NULL, 'direct', 'assets/img/products/clamp-multimeter.jpg', NULL, 0, 1, 0, 4.80, 127, 1, '2026-12-13 17:45:08'),
(37, 7, '4-Way Surge Power Extension Socket', 'extension-socket-4way', 'UM-ELC-003', 'Trading', 0, 540.00, 650.00, 84, 'pcs', 'Heavy-duty 3-meter copper cord 4-socket multi-plug with individual switches.', 'Fire-retardant polycarbonate shell with surge protection and child safety shutters.', NULL, 'direct', 'assets/img/products/extension-socket.jpg', NULL, 0, 0, 0, 4.70, 250, 1, '2026-12-13 17:45:08'),
(38, 7, 'LED Rechargeable Work Floodlight 30W', 'led-work-floodlight-30w', 'UM-ELC-004', 'Trading', 0, 890.00, 1080.00, 46, 'pcs', 'Portable waterproof 30W COB LED emergency & workshop stand light.', '3 brightness modes + SOS flash with USB power-bank output and 6-hour battery runtime.', NULL, 'direct', 'assets/img/products/led-floodlight.jpg', NULL, 0, 1, 1, 4.90, 144, 1, '2026-12-13 17:45:08'),
(39, 8, 'Hot Melt Glue Gun 60W + 10 Sticks', 'hot-melt-glue-gun-60w', 'UM-GLU-001', 'Utilify', 1, 460.00, 550.00, 76, 'kit', 'Fast-heat 60W electric hot glue gun with precision copper nozzle & 10 sticks.', 'Heats up in 90 seconds for wood, fabric, electronics DIY, craft bonding, and household repairs.', NULL, 'direct', 'assets/img/products/glue-gun.jpg', 'OWN BRAND', 1, 0, 1, 4.80, 288, 1, '2026-12-13 17:45:08'),
(40, 8, 'Epoxy Steel Cold Weld Adhesive', 'epoxy-steel-adhesive', 'UM-GLU-002', 'Trading', 0, 240.00, 290.00, 110, 'pcs', 'Two-part rapid cure high-strength metal, pipe & ceramic epoxy bond.', 'Sets in 5 minutes and cures steel-hard to seal leaks, cracks, and broken tool housings.', NULL, 'direct', 'assets/img/products/epoxy-adhesive.jpg', NULL, 0, 0, 0, 4.80, 192, 1, '2026-12-13 17:45:08'),
(41, 8, 'Clear Silicone Sealant Tube 300ml', 'clear-silicone-sealant', 'UM-GLU-003', 'Trading', 0, 310.00, 370.00, 95, 'tube', '100% waterproof anti-fungal acetoxy silicone gap sealant for glass & sinks.', 'Flexible permanently waterproof seal for kitchen basins, bathroom tiles, and aluminum window frames.', NULL, 'direct', 'assets/img/products/silicone-sealant.jpg', NULL, 0, 1, 0, 4.70, 174, 1, '2026-12-13 17:45:08'),
(42, 12, 'Utilify Pro Paint Brush Set (3-Pack)', 'hmbr-pro-paint-brush-set', 'UM-PNT-001', 'Utilify', 1, 435.00, 520.00, 81, 'set', '1\", 2\" & 3\" thick natural-synthetic blend bristle wall & wood paint brushes.', 'Zero-shed ferrule and lacquered hardwood handle deliver smooth, streak-free emulsion and enamel coats.', NULL, 'direct', 'assets/img/products/paint-brush-set.jpg', 'OWN BRAND', 0, 0, 1, 4.80, 186, 1, '2026-12-13 17:45:08'),
(43, 12, 'Paint Roller, Tray & Putty Scraper Kit', 'paint-roller-tray-kit', 'UM-PNT-002', 'Trading', 0, 580.00, 690.00, 58, 'kit', '9-inch high-density microfiber roller frame with ribbed paint tray & steel scraper.', 'Covers large interior walls fast with minimal splatter; reusable deep-well plastic tray.', NULL, 'direct', 'assets/img/products/paint-roller-kit.jpg', NULL, 0, 1, 0, 4.80, 146, 1, '2026-12-13 17:45:08'),
(44, 3, 'Reinforced Garden Hose Pipe 15M', 'garden-hose-pipe-15m', 'UM-GRD-003', 'Trading', 0, 890.00, 1050.00, 36, 'roll', '3-layer anti-kink flexible PVC braided garden & car wash water hose.', 'Weather-resistant UV-protected hose handles high water pressure without twisting or bursting.', NULL, 'direct', 'assets/img/products/garden-hose.jpg', NULL, 0, 1, 0, 4.80, 132, 1, '2026-12-13 17:45:08'),
(45, 3, 'Hand Trowel, Fork & Cultivator 3pc Set', 'garden-trowel-set-3pc', 'UM-GRD-004', 'Trading', 0, 360.00, 430.00, 62, 'set', 'Rust-proof stainless steel potting trowel, transplanter & 3-prong cultivator.', 'Ergonomic soft-grip handles designed for rooftop gardens, balcony pots, and flowerbeds.', NULL, 'direct', 'assets/img/products/garden-trowel-set.jpg', NULL, 0, 0, 0, 4.80, 155, 1, '2026-12-13 17:45:08'),
(46, 4, 'Zepto Mosquito & Flying Insect Spray', 'zepto-mosquito-spray', 'UM-PST-001', 'Zepto', 1, 290.00, 340.00, 140, '400ml', 'Fast-knockdown indoor mosquito, fly, and dengue vector control aerosol.', 'Low-odor formulation instantly clears bedrooms and living areas with lasting barrier effect.', NULL, 'direct', 'assets/img/products/insect-spray.jpg', 'OWN BRAND', 1, 0, 0, 4.80, 265, 1, '2026-12-13 17:45:08'),
(47, 4, 'Ultrasonic Pest & Rodent Repeller', 'ultrasonic-pest-repeller', 'UM-PST-002', 'Trading', 0, 650.00, 790.00, 50, 'pcs', 'Chemical-free wall plug-in dual-frequency ultrasonic pest deterrent.', 'Safe around family and pets; emits sweeping acoustic pulses uncomfortable for mice, cockroaches, and mosquitoes.', NULL, 'direct', 'assets/img/products/ultrasonic-repeller.jpg', NULL, 0, 1, 1, 4.70, 138, 1, '2026-12-13 17:45:08'),
(48, 5, 'Double Stainless Steel Pet Feeder Bowl', 'double-pet-feeder-bowl', 'UM-PET-001', 'Trading', 0, 440.00, 520.00, 48, 'set', 'Twin food-grade stainless bowls on anti-spill non-slip silicone base mat.', 'Dishwasher-safe removable bowls prevent tipping and keep floors clean for cats and dogs.', NULL, 'direct', 'assets/img/products/pet-bowl.jpg', NULL, 0, 1, 0, 4.90, 119, 1, '2026-12-13 17:45:08'),
(49, 5, 'Pet Grooming Deshedding Brush', 'pet-deshedding-brush', 'UM-PET-002', 'Trading', 0, 320.00, 390.00, 65, 'pcs', 'Self-cleaning gentle stainless steel bristle brush for cats and dogs.', 'One-click fur release button removes loose undercoat hair effortlessly while massaging skin.', NULL, 'direct', 'assets/img/products/pet-brush.jpg', NULL, 0, 0, 0, 4.80, 130, 1, '2026-12-13 17:45:08'),
(50, 13, 'Baby Safety Cabinet & Drawer Locks (6-Pack)', 'baby-safety-cabinet-locks', 'UM-BBY-001', 'Trading', 0, 260.00, 320.00, 80, 'pack', 'Tool-free 3M adhesive child-proof safety latches for cabinets and fridge.', 'Keeps toddlers away from cleaning chemicals, tools, and sharp kitchen drawers safely.', NULL, 'direct', 'assets/img/products/baby-safety-industrial.jpg', NULL, 0, 1, 0, 4.90, 108, 1, '2026-12-13 17:45:08'),
(51, 15, 'Industrial Safety Helmet & Cut-Resistant Gloves', 'industrial-safety-helmet-gloves', 'UM-IND-001', 'Utilify', 1, 780.00, 920.00, 40, 'set', 'ABS ventilated construction hard hat paired with nitrile-grip safety gloves.', 'Certified impact protection kit for site engineers, warehouse teams, and home contractors.', NULL, 'direct', 'assets/img/products/baby-safety-industrial.jpg', 'OWN BRAND', 0, 0, 1, 4.90, 96, 1, '2026-12-13 17:45:08'),
(156, 15, 'Kata tar (কাঁটাতার)', 'kata-tar-cfc19c', 'UM-CFC19C', 'Trading', 0, 200.00, 200.00, 40, 'pcs', 'Kata tar (কাঁটাতার)', 'Kata tar (কাঁটাতার)', '[{\"label\":\"1 feet\",\"price\":200,\"original_price\":200},{\"label\":\"2 feet\",\"price\":380,\"original_price\":380}]', 'view', 'assets/img/uploads/prod_1797186802_6a118547.jpg', NULL, 1, 1, 1, 4.80, 0, 1, '2026-12-13 18:34:16');

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `rating` tinyint(4) NOT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`id`, `product_id`, `user_id`, `rating`, `comment`, `created_at`) VALUES
(1, 1, 2, 5, 'Very heavy stainless steel body, keys turn smoothly. Great quality!', '2026-12-13 17:45:08'),
(2, 2, 3, 5, 'Clean Ol removes stubborn tiles stain effortlessly. Fast delivery in Dhaka.', '2026-12-13 17:45:08'),
(3, 9, 2, 5, 'Everything needed to wash my car at home. Spray nozzle pressure is great.', '2026-12-13 17:45:08');

-- --------------------------------------------------------

--
-- Table structure for table `site_settings`
--

CREATE TABLE `site_settings` (
  `setting_key` varchar(64) NOT NULL,
  `setting_value` text NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `site_settings`
--

INSERT INTO `site_settings` (`setting_key`, `setting_value`, `updated_at`) VALUES
('campaign_offer', '{\"badge\":\"Campaign Offer\",\"title\":\"Smart Utility Deals\",\"primary_coupon_id\":4,\"secondary_coupon_id\":0,\"custom_note\":\"none\",\"cta_text\":\"View Featured Offers\",\"target_tab\":\"all\"}', '2026-12-13 18:49:35');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','customer','delivery') NOT NULL DEFAULT 'customer',
  `city` varchar(60) NOT NULL DEFAULT 'Dhaka',
  `address` text DEFAULT NULL,
  `profile_image` varchar(255) DEFAULT NULL,
  `vehicle_type` varchar(60) DEFAULT NULL,
  `nid_or_dl_number` varchar(60) DEFAULT NULL,
  `rider_badge_id` varchar(40) DEFAULT NULL,
  `license_status` enum('none','pending','verified','suspended') NOT NULL DEFAULT 'none',
  `license_issued_at` datetime DEFAULT NULL,
  `license_expires_at` date DEFAULT NULL,
  `availability_status` enum('available','busy','offline') NOT NULL DEFAULT 'available',
  `avatar_color` varchar(20) NOT NULL DEFAULT '#0d2235',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login_at` datetime DEFAULT NULL,
  `login_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password_hash`, `role`, `city`, `address`, `profile_image`, `vehicle_type`, `nid_or_dl_number`, `rider_badge_id`, `license_status`, `license_issued_at`, `license_expires_at`, `availability_status`, `avatar_color`, `is_active`, `last_login_at`, `login_count`, `created_at`) VALUES
(1, 'Utilify Admin', 'admin@utilify.shop', '01940538340', '$2y$10$wA.8cVwZ4dBtJaeqCEuRZOeB6NyrBAzgLAarUeZGgF0MPx8ZdhK2K', 'admin', 'Dhaka', 'Utilify Office, Dhaka 1212', 'assets/img/avatars/admin-default.jpg', NULL, NULL, NULL, 'none', NULL, NULL, 'available', '#0d2235', 1, '2026-12-14 00:59:30', 11, '2026-12-13 17:45:07'),
(2, 'Ariful Islam', 'customer@utilify.shop', '+880 1711-223344', '$2y$10$94TWrc1VHafXVCLqwrClau999whVmYk/.bp7lnz1bB0bh/e49FevO', 'customer', 'Dhaka', 'House 24, Road 7, Dhanmondi, Dhaka 1205', 'assets/img/avatars/customer-1.jpg', NULL, NULL, NULL, 'none', NULL, NULL, 'available', '#c85012', 1, '2026-12-14 00:59:30', 3, '2026-12-13 17:45:07'),
(3, 'Nusrat Jahan', 'nusrat@utilify.shop', '+880 1819-445566', '$2y$10$XY0.YpQzCFBGuo/zSW1jPOeSKUfMet.8oyPvUzokvBm11EHjvIT/.', 'customer', 'Dhaka', 'Flat 4B, Block C, Bashundhara R/A, Dhaka 1229', 'assets/img/avatars/customer-2.jpg', NULL, NULL, NULL, 'none', NULL, NULL, 'available', '#0d9488', 1, NULL, 0, '2026-12-13 17:45:07'),
(4, 'Kamrul Hasan', 'rider1@utilify.shop', '+880 1612-778899', '$2y$10$XBT46Bn.4mmyaHESg9.nI.qiP/RA7TKQYQPvy/mdKqskMQ1QQC3R2', 'delivery', 'Dhaka', 'Mirpur 10 Hub, Dhaka', 'assets/img/avatars/rider-1.jpg', 'Motorbike (DH-LA-4412)', 'NID-199645281901', 'UTL-RDR-2026-0004', 'suspended', '2026-12-13 18:45:07', '2028-12-31', 'available', '#1d4ed8', 0, NULL, 0, '2026-12-13 17:45:07'),
(5, 'Shakib Mia', 'rider2@utilify.shop', '+880 1913-889900', '$2y$10$MiBpKEUd3nMuq0U7iPTeZOvQ/CRT4Co/XQu.KEZOKJmmm7NvTzhji', 'delivery', 'Dhaka', 'Uttara Sector 7 Hub, Dhaka', 'assets/img/avatars/rider-2.jpg', 'Delivery Van (DH-METRO-8821)', 'DL-DHAKA-88341209', 'UTL-RDR-2026-0005', 'suspended', '2026-12-13 18:45:07', '2028-12-31', 'available', '#7c3aed', 0, NULL, 0, '2026-12-13 17:45:08'),
(33, 'Nayem', 'nayem@gmail.com', '01708904081', '$2y$10$QZhRXm/lqzuqiMD1SU/nAOnH0/7xbODemsT7wyG/sjc4jhWh07yry', 'delivery', 'Mymensingh', 'dhaka', 'assets/img/avatars/avatar_1797186355_d05b88e7.jpg', 'bike', '123456789', 'UTL-RDR-2026-0033', 'verified', '2026-12-13 19:25:56', '2028-12-13', 'available', '#7c3aed', 1, '2026-12-14 00:50:21', 2, '2026-12-13 18:25:56'),
(39, 'Redwan Rafi', 'redwanrafi8659@gmail.com', '01940538340', '$2y$10$KfQ8as6OvbzjwRNoPGEfBOQHLKku9VQUS314ucY5CwCsKC4.ocGIC', 'customer', 'Mymensingh', 'Bashundhara', 'assets/img/avatars/avatar_1797187365_b85ece33.jpg', NULL, NULL, NULL, 'none', NULL, NULL, 'available', '#0d2235', 1, '2026-12-14 00:42:45', 1, '2026-12-13 18:42:45');

-- --------------------------------------------------------

--
-- Table structure for table `wishlists`
--

CREATE TABLE `wishlists` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `product_id` int(10) UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `wishlists`
--

INSERT INTO `wishlists` (`id`, `user_id`, `product_id`, `created_at`) VALUES
(1, 39, 16, '2026-12-13 18:45:20');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `callback_requests`
--
ALTER TABLE `callback_requests`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_cart_user_prod_var` (`user_id`,`product_id`,`variant`),
  ADD KEY `fk_cart_prod` (`product_id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_categories_slug` (`slug`);

--
-- Indexes for table `coupons`
--
ALTER TABLE `coupons`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_coupon_code` (`code`);

--
-- Indexes for table `hero_banners`
--
ALTER TABLE `hero_banners`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `login_logs`
--
ALTER TABLE `login_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ll_user` (`user_id`),
  ADD KEY `idx_ll_created` (`created_at`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_notif_user` (`user_id`,`is_read`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_order_code` (`order_code`),
  ADD KEY `idx_orders_customer` (`customer_id`),
  ADD KEY `idx_orders_delivery` (`delivery_man_id`),
  ADD KEY `idx_orders_status` (`status`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_order_items_order` (`order_id`),
  ADD KEY `fk_oi_product` (`product_id`);

--
-- Indexes for table `order_messages`
--
ALTER TABLE `order_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_om_order` (`order_id`),
  ADD KEY `fk_om_sender` (`sender_id`);

--
-- Indexes for table `order_timeline`
--
ALTER TABLE `order_timeline`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ot_order` (`order_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_products_slug` (`slug`),
  ADD UNIQUE KEY `uniq_products_sku` (`sku`),
  ADD KEY `idx_products_cat` (`category_id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_rev_prod` (`product_id`),
  ADD KEY `fk_rev_user` (`user_id`);

--
-- Indexes for table `site_settings`
--
ALTER TABLE `site_settings`
  ADD PRIMARY KEY (`setting_key`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_users_email` (`email`),
  ADD UNIQUE KEY `uniq_users_badge` (`rider_badge_id`),
  ADD KEY `idx_users_role` (`role`);

--
-- Indexes for table `wishlists`
--
ALTER TABLE `wishlists`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_wishlist_user_prod` (`user_id`,`product_id`),
  ADD KEY `fk_wish_prod` (`product_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `callback_requests`
--
ALTER TABLE `callback_requests`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=113;

--
-- AUTO_INCREMENT for table `coupons`
--
ALTER TABLE `coupons`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=30;

--
-- AUTO_INCREMENT for table `hero_banners`
--
ALTER TABLE `hero_banners`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `login_logs`
--
ALTER TABLE `login_logs`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=34;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `order_messages`
--
ALTER TABLE `order_messages`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `order_timeline`
--
ALTER TABLE `order_timeline`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=157;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT for table `wishlists`
--
ALTER TABLE `wishlists`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `fk_cart_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `login_logs`
--
ALTER TABLE `login_logs`
  ADD CONSTRAINT `fk_ll_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_orders_delivery` FOREIGN KEY (`delivery_man_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_oi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `order_messages`
--
ALTER TABLE `order_messages`
  ADD CONSTRAINT `fk_om_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_om_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `order_timeline`
--
ALTER TABLE `order_timeline`
  ADD CONSTRAINT `fk_ot_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `fk_rev_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_rev_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `wishlists`
--
ALTER TABLE `wishlists`
  ADD CONSTRAINT `fk_wish_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_wish_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
