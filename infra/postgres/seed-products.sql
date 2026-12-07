-- =============================================================================
-- E-Commerce Microservices Platform — Seed 50 Sample Products & Inventory
-- =============================================================================
-- Usage with psql:
--   psql -h localhost -p 5432 -U postgres -f infra/postgres/seed-products.sql
--
-- Usage with pgAdmin Query Tool:
--   1. Open Query Tool on database "ecommerce_product" and run Part 1.
--   2. Open Query Tool on database "ecommerce_inventory" and run Part 2
--      (adjusting product_id mapping if your product IDs differ).
-- =============================================================================

-- =============================================================================
-- PART 1: Products (database: ecommerce_product)
-- =============================================================================
\connect ecommerce_product

INSERT INTO products (name, description, price, sku, available, image_url, created_at, updated_at)
VALUES
  ('Wireless Noise-Cancelling Headphones', 'Over-ear ANC Bluetooth 5.3 headphones with 35-hour battery life.', 199.99, 'AUD-WH-101', true, 'https://picsum.photos/seed/AUD-WH-101/600/400', NOW(), NOW()),
  ('Mechanical Keyboard TKL', 'Compact tenkeyless mechanical keyboard with hot-swappable tactile switches.', 119.50, 'PER-KB-102', true, 'https://picsum.photos/seed/PER-KB-102/600/400', NOW(), NOW()),
  ('Ergonomic Wireless Mouse', 'Contoured vertical wireless mouse with adjustable DPI and USB-C charging.', 54.99, 'PER-MS-103', true, 'https://picsum.photos/seed/PER-MS-103/600/400', NOW(), NOW()),
  ('27-Inch 4K IPS Monitor', 'Ultra-sharp UHD display with 99% sRGB coverage and USB-C power delivery.', 379.00, 'MON-4K-104', true, 'https://picsum.photos/seed/MON-4K-104/600/400', NOW(), NOW()),
  ('USB-C 10-in-1 Docking Station', 'Dual HDMI 4K hub with Gigabit Ethernet, SD card reader, and 100W PD.', 79.99, 'ACC-HB-105', true, 'https://picsum.photos/seed/ACC-HB-105/600/400', NOW(), NOW()),
  ('1TB NVMe Portable SSD', 'Pocket-sized aluminum external SSD with 1050 MB/s read speeds.', 109.00, 'STR-SS-106', true, 'https://picsum.photos/seed/STR-SS-106/600/400', NOW(), NOW()),
  ('Smart LED Desk Lamp', 'Dimmable architect desk lamp with stepless color temperature control.', 44.95, 'HOM-LP-107', true, 'https://picsum.photos/seed/HOM-LP-107/600/400', NOW(), NOW()),
  ('Aluminum Laptop Stand', 'Foldable ventilated riser compatible with 11 to 17-inch laptops.', 34.50, 'OFF-ST-108', true, 'https://picsum.photos/seed/OFF-ST-108/600/400', NOW(), NOW()),
  ('1080p Autofocus Webcam', 'Full HD streaming webcam with dual stereo mics and privacy shutter.', 64.00, 'PER-WC-109', true, 'https://picsum.photos/seed/PER-WC-109/600/400', NOW(), NOW()),
  ('Studio Condenser USB Microphone', 'Cardioid podcasting microphone with shock mount and pop filter.', 89.99, 'AUD-MC-110', true, 'https://picsum.photos/seed/AUD-MC-110/600/400', NOW(), NOW()),
  ('65W GaN Fast Charger', 'Compact dual USB-C and USB-A wall adapter for laptops and phones.', 39.99, 'PWR-CG-111', true, 'https://picsum.photos/seed/PWR-CG-111/600/400', NOW(), NOW()),
  ('20000mAh Power Bank', 'High-capacity portable battery pack with 45W USB-C PD output.', 49.99, 'PWR-PB-112', true, 'https://picsum.photos/seed/PWR-PB-112/600/400', NOW(), NOW()),
  ('Braided USB-C Cable 2m', 'Nylon-braided 100W E-Marker charging and data transfer cable.', 14.99, 'ACC-CB-113', true, 'https://picsum.photos/seed/ACC-CB-113/600/400', NOW(), NOW()),
  ('Smartwatch Sport Edition', 'AMOLED fitness watch with heart-rate, SpO2, and 10-day battery.', 149.00, 'WRB-SW-114', true, 'https://picsum.photos/seed/WRB-SW-114/600/400', NOW(), NOW()),
  ('True Wireless Earbuds Pro', 'Sweat-resistant ANC earbuds with wireless charging case.', 129.00, 'AUD-EB-115', true, 'https://picsum.photos/seed/AUD-EB-115/600/400', NOW(), NOW()),
  ('Portable Bluetooth Speaker', 'IP67 waterproof outdoor speaker with 360-degree stereo sound.', 69.99, 'AUD-SP-116', true, 'https://picsum.photos/seed/AUD-SP-116/600/400', NOW(), NOW()),
  ('Mesh Ergonomic Office Chair', 'Breathable lumbar-support task chair with 3D adjustable armrests.', 289.00, 'OFF-CH-117', true, 'https://picsum.photos/seed/OFF-CH-117/600/400', NOW(), NOW()),
  ('Electric Standing Desk Frame', 'Dual-motor height-adjustable desk frame with 4 memory presets.', 329.00, 'OFF-DK-118', true, 'https://picsum.photos/seed/OFF-DK-118/600/400', NOW(), NOW()),
  ('Extended Wool Desk Mat', '900x400mm felt and natural rubber desk pad for keyboard and mouse.', 26.99, 'OFF-MT-119', true, 'https://picsum.photos/seed/OFF-MT-119/600/400', NOW(), NOW()),
  ('Under-Desk Cable Management Tray', 'Powder-coated steel organizer tray for power strips and bricks.', 29.50, 'OFF-CM-120', true, 'https://picsum.photos/seed/OFF-CM-120/600/400', NOW(), NOW()),
  ('Pour-Over Gooseneck Kettle', 'Precision temperature-control electric kettle in matte black.', 84.00, 'KIT-KT-121', true, 'https://picsum.photos/seed/KIT-KT-121/600/400', NOW(), NOW()),
  ('Burr Coffee Grinder', 'Conical stainless steel grinder with 40 micro-step settings.', 114.99, 'KIT-GR-122', true, 'https://picsum.photos/seed/KIT-GR-122/600/400', NOW(), NOW()),
  ('Digital Kitchen Scale', '0.1g precision waterproof stainless steel food and coffee scale.', 24.99, 'KIT-SC-123', true, 'https://picsum.photos/seed/KIT-SC-123/600/400', NOW(), NOW()),
  ('Insulated Stainless Tumbler 20oz', 'Double-wall vacuum insulated travel mug with leakproof lid.', 22.95, 'KIT-TM-124', true, 'https://picsum.photos/seed/KIT-TM-124/600/400', NOW(), NOW()),
  ('Air Fryer 5.5L Digital', 'Rapid-air convection fryer with 8 presets and dishwasher-safe basket.', 119.00, 'KIT-AF-125', true, 'https://picsum.photos/seed/KIT-AF-125/600/400', NOW(), NOW()),
  ('Cast Iron Skillet 12-Inch', 'Pre-seasoned heavy-duty skillet for stovetop, oven, or grill.', 42.00, 'KIT-SK-126', true, 'https://picsum.photos/seed/KIT-SK-126/600/400', NOW(), NOW()),
  ('Chef Knife 8-Inch Damascus', 'High-carbon stainless steel blade with ergonomic pakkawood handle.', 74.99, 'KIT-KN-127', true, 'https://picsum.photos/seed/KIT-KN-127/600/400', NOW(), NOW()),
  ('Bamboo Cutting Board Set', '3-piece organic bamboo prep boards with juice grooves.', 31.99, 'KIT-CB-128', true, 'https://picsum.photos/seed/KIT-CB-128/600/400', NOW(), NOW()),
  ('HEPA Air Purifier', 'True H13 HEPA room purifier for bedrooms and home offices.', 139.99, 'HOM-AP-129', true, 'https://picsum.photos/seed/HOM-AP-129/600/400', NOW(), NOW()),
  ('Ultrasonic Cool Mist Humidifier', 'Quiet 4L top-fill humidifier with automatic humidity sensor.', 52.00, 'HOM-HM-130', true, 'https://picsum.photos/seed/HOM-HM-130/600/400', NOW(), NOW()),
  ('Smart Wi-Fi Plug 4-Pack', 'Voice-compatible energy monitoring smart outlets.', 32.99, 'HOM-SP-131', true, 'https://picsum.photos/seed/HOM-SP-131/600/400', NOW(), NOW()),
  ('Robot Vacuum Cleaner', 'LiDAR-mapping robotic vacuum with 4000Pa suction and self-charging.', 299.00, 'HOM-RV-132', true, 'https://picsum.photos/seed/HOM-RV-132/600/400', NOW(), NOW()),
  ('Weighted Blanket 15lb', 'Breathable organic cotton cooling weighted throw blanket.', 68.00, 'HOM-WB-133', true, 'https://picsum.photos/seed/HOM-WB-133/600/400', NOW(), NOW()),
  ('Memory Foam Contour Pillow', 'Ergonomic cervical support pillow with washable bamboo cover.', 45.00, 'HOM-PL-134', true, 'https://picsum.photos/seed/HOM-PL-134/600/400', NOW(), NOW()),
  ('Minimalist Ceramic Vase Set', 'Set of 3 matte stoneware vases for modern shelf styling.', 38.00, 'HOM-VS-135', true, 'https://picsum.photos/seed/HOM-VS-135/600/400', NOW(), NOW()),
  ('Adjustable Dumbbell Pair 24kg', 'Quick-dial weight-selecting dumbbells with compact storage trays.', 249.00, 'FIT-DB-136', true, 'https://picsum.photos/seed/FIT-DB-136/600/400', NOW(), NOW()),
  ('TPE Non-Slip Yoga Mat', '6mm cushioned alignment yoga and pilates mat with carry strap.', 34.99, 'FIT-YM-137', true, 'https://picsum.photos/seed/FIT-YM-137/600/400', NOW(), NOW()),
  ('Resistance Bands 5-Level Set', 'Natural latex loop bands with door anchor and travel pouch.', 19.99, 'FIT-RB-138', true, 'https://picsum.photos/seed/FIT-RB-138/600/400', NOW(), NOW()),
  ('Percussion Massage Gun', 'Quiet brushless deep-tissue massager with 6 attachment heads.', 94.99, 'FIT-MG-139', true, 'https://picsum.photos/seed/FIT-MG-139/600/400', NOW(), NOW()),
  ('Smart Jump Rope', 'Ball-bearing speed rope with digital revolution and calorie counter.', 24.50, 'FIT-JR-140', true, 'https://picsum.photos/seed/FIT-JR-140/600/400', NOW(), NOW()),
  ('Water-Resistant Tech Backpack', '22L commuter backpack with padded 16-inch laptop compartment.', 89.00, 'TRV-BP-141', true, 'https://picsum.photos/seed/TRV-BP-141/600/400', NOW(), NOW()),
  ('Hardshell Carry-On Suitcase', 'Lightweight polycarbonate spinner luggage with TSA lock.', 159.00, 'TRV-LG-142', true, 'https://picsum.photos/seed/TRV-LG-142/600/400', NOW(), NOW()),
  ('Compression Packing Cubes 6-Set', 'Ripstop nylon travel organizers for carry-on efficiency.', 29.99, 'TRV-PC-143', true, 'https://picsum.photos/seed/TRV-PC-143/600/400', NOW(), NOW()),
  ('Universal Travel Adapter', 'All-in-one international plug adapter with 4 USB ports.', 27.99, 'TRV-TA-144', true, 'https://picsum.photos/seed/TRV-TA-144/600/400', NOW(), NOW()),
  ('RFID Blocking Leather Wallet', 'Slim full-grain bifold wallet with quick-access card slot.', 39.50, 'ACC-WL-145', true, 'https://picsum.photos/seed/ACC-WL-145/600/400', NOW(), NOW()),
  ('Polarized Classic Sunglasses', 'UV400 polarized acetate frame sunglasses with hard case.', 48.00, 'ACC-SG-146', true, 'https://picsum.photos/seed/ACC-SG-146/600/400', NOW(), NOW()),
  ('2TB External Backup HDD', 'Slim USB 3.2 portable hard drive for automatic backups.', 74.00, 'STR-HD-147', true, 'https://picsum.photos/seed/STR-HD-147/600/400', NOW(), NOW()),
  ('Wi-Fi 6E Mesh Router', 'Tri-band whole-home mesh router covering up to 3,000 sq ft.', 189.00, 'NET-RT-148', true, 'https://picsum.photos/seed/NET-RT-148/600/400', NOW(), NOW()),
  ('8-Port Gigabit Managed Switch', 'Fanless metal desktop Ethernet switch for home labs and offices.', 46.99, 'NET-SW-149', true, 'https://picsum.photos/seed/NET-SW-149/600/400', NOW(), NOW()),
  ('Limited Edition Matte Desk Clock', 'Minimalist aluminum flip-style digital desk clock.', 59.00, 'HOM-CK-150', false, 'https://picsum.photos/seed/HOM-CK-150/600/400', NOW(), NOW())
ON CONFLICT (sku) DO UPDATE
SET image_url = COALESCE(products.image_url, EXCLUDED.image_url),
    updated_at = NOW();

-- =============================================================================
-- PART 2: Inventory Stock (database: ecommerce_inventory)
-- =============================================================================
\connect ecommerce_inventory

INSERT INTO inventory_items (product_id, available_quantity, reserved_quantity, updated_at, version)
VALUES
  (2, 24, 0, NOW(), 0),
  (3, 18, 0, NOW(), 0),
  (4, 42, 0, NOW(), 0),
  (5, 9, 0, NOW(), 0),
  (6, 31, 0, NOW(), 0),
  (7, 15, 0, NOW(), 0),
  (8, 27, 0, NOW(), 0),
  (9, 50, 0, NOW(), 0),
  (10, 22, 0, NOW(), 0),
  (11, 12, 0, NOW(), 0),
  (12, 60, 0, NOW(), 0),
  (13, 33, 0, NOW(), 0),
  (14, 95, 0, NOW(), 0),
  (15, 14, 0, NOW(), 0),
  (16, 28, 0, NOW(), 0),
  (17, 19, 0, NOW(), 0),
  (18, 4, 0, NOW(), 0),
  (19, 3, 0, NOW(), 0),
  (20, 45, 0, NOW(), 0),
  (21, 38, 0, NOW(), 0),
  (22, 16, 0, NOW(), 0),
  (23, 11, 0, NOW(), 0),
  (24, 40, 0, NOW(), 0),
  (25, 72, 0, NOW(), 0),
  (26, 8, 0, NOW(), 0),
  (27, 20, 0, NOW(), 0),
  (28, 13, 0, NOW(), 0),
  (29, 29, 0, NOW(), 0),
  (30, 10, 0, NOW(), 0),
  (31, 17, 0, NOW(), 0),
  (32, 54, 0, NOW(), 0),
  (33, 5, 0, NOW(), 0),
  (34, 21, 0, NOW(), 0),
  (35, 36, 0, NOW(), 0),
  (36, 25, 0, NOW(), 0),
  (37, 4, 0, NOW(), 0),
  (38, 44, 0, NOW(), 0),
  (39, 68, 0, NOW(), 0),
  (40, 15, 0, NOW(), 0),
  (41, 32, 0, NOW(), 0),
  (42, 19, 0, NOW(), 0),
  (43, 7, 0, NOW(), 0),
  (44, 41, 0, NOW(), 0),
  (45, 55, 0, NOW(), 0),
  (46, 30, 0, NOW(), 0),
  (47, 26, 0, NOW(), 0),
  (48, 14, 0, NOW(), 0),
  (49, 9, 0, NOW(), 0),
  (50, 0, 0, NOW(), 0),
  (51, 2, 0, NOW(), 0)
ON CONFLICT (product_id) DO NOTHING;
