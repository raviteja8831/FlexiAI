-- FlexieAI Database Schema
-- Outdoor advertising space (banners/flexes/hoardings) booking marketplace
CREATE DATABASE IF NOT EXISTS flexie_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE flexie_ai;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL UNIQUE,
  email VARCHAR(100),
  password_hash VARCHAR(255),
  role ENUM('customer', 'owner', 'admin', 'designer') DEFAULT 'customer',
  otp_code VARCHAR(6),
  otp_expires_at DATETIME,
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  push_token VARCHAR(500),
  profile_image VARCHAR(500),
  last_login DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- MASTER: FLEXIE TYPES (admin-managed, drives dynamic listing forms)
-- ============================================================
CREATE TABLE IF NOT EXISTS flexie_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(255),
  spec_template JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- LOCATIONS (normalized, grow-on-write)
-- ============================================================
CREATE TABLE IF NOT EXISTS countries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  iso_code VARCHAR(3),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_country_name (name)
);

CREATE TABLE IF NOT EXISTS states (
  id INT AUTO_INCREMENT PRIMARY KEY,
  country_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE CASCADE,
  UNIQUE KEY uq_state_country (country_id, name)
);

CREATE TABLE IF NOT EXISTS cities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  state_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE CASCADE,
  UNIQUE KEY uq_city_state (state_id, name)
);

CREATE TABLE IF NOT EXISTS areas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  city_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE CASCADE,
  UNIQUE KEY uq_area_city (city_id, name)
);

-- ============================================================
-- OWNER PLACES (listings)
-- ============================================================
CREATE TABLE IF NOT EXISTS owner_places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  flexie_type_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  specs JSON,
  address_line VARCHAR(300),
  country_id INT,
  state_id INT,
  city_id INT,
  area_id INT,
  pincode VARCHAR(12),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  ownership_type ENUM('private', 'government') DEFAULT 'private',
  price_per_day DECIMAL(10, 2),
  price_per_week DECIMAL(10, 2),
  price_per_month DECIMAL(10, 2),
  min_booking_days INT DEFAULT 1,
  status ENUM('draft', 'pending_approval', 'approved', 'rejected', 'inactive', 'suspended') DEFAULT 'draft',
  rejection_reason TEXT,
  approved_by INT,
  approved_at DATETIME,
  view_count INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flexie_type_id) REFERENCES flexie_types(id),
  FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE SET NULL,
  FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE SET NULL,
  FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE SET NULL,
  FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE SET NULL,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS place_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500),
  is_primary BOOLEAN DEFAULT FALSE,
  display_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (place_id) REFERENCES owner_places(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS place_blocked_dates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason VARCHAR(300),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (place_id) REFERENCES owner_places(id) ON DELETE CASCADE
);

-- ============================================================
-- BOOKINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  customer_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days INT NOT NULL,
  price_per_day_snapshot DECIMAL(10, 2),
  subtotal_amount DECIMAL(12, 2) NOT NULL,
  commission_percent_snapshot DECIMAL(5, 2),
  commission_amount DECIMAL(12, 2),
  total_amount DECIMAL(12, 2) NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'payment_pending', 'paid', 'active', 'completed', 'cancelled', 'expired') DEFAULT 'pending',
  owner_response_reason TEXT,
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responded_at DATETIME,
  hold_expires_at DATETIME,
  reminder_sent BOOLEAN DEFAULT FALSE,
  cancelled_by INT,
  cancellation_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (place_id) REFERENCES owner_places(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- PAYMENTS (PhonePe ledger)
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  merchant_transaction_id VARCHAR(64) NOT NULL UNIQUE,
  phonepe_transaction_id VARCHAR(64),
  amount DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  status ENUM('initiated', 'pending', 'success', 'failed', 'cancelled', 'refunded') DEFAULT 'initiated',
  payment_instrument VARCHAR(50),
  raw_request JSON,
  raw_response JSON,
  raw_callback_payload JSON,
  initiated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

-- ============================================================
-- INVOICES
-- ============================================================
CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  payment_id INT,
  invoice_number VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  owner_id INT NOT NULL,
  subtotal_amount DECIMAL(12, 2) NOT NULL,
  commission_amount DECIMAL(12, 2) DEFAULT 0,
  tax_amount DECIMAL(12, 2) DEFAULT 0,
  total_amount DECIMAL(12, 2) NOT NULL,
  invoice_date DATE NOT NULL,
  pdf_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- OWNER PAYOUTS / SETTLEMENT
-- ============================================================
CREATE TABLE IF NOT EXISTS owner_payouts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  booking_id INT NOT NULL,
  invoice_id INT,
  gross_amount DECIMAL(12, 2) NOT NULL,
  commission_deducted DECIMAL(12, 2) DEFAULT 0,
  net_payout_amount DECIMAL(12, 2) NOT NULL,
  status ENUM('pending', 'processing', 'paid', 'failed') DEFAULT 'pending',
  payout_reference VARCHAR(100),
  paid_at DATETIME,
  marked_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
  FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- PLATFORM SETTINGS (admin-editable config)
-- ============================================================
CREATE TABLE IF NOT EXISTS platform_settings (
  key_name VARCHAR(60) PRIMARY KEY,
  value TEXT,
  updated_by INT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- NOTIFICATION TEMPLATES (admin-managed)
-- ============================================================
CREATE TABLE IF NOT EXISTS notification_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_key VARCHAR(60) NOT NULL UNIQUE,
  title_template VARCHAR(200) NOT NULL,
  body_template TEXT NOT NULL,
  channels JSON DEFAULT ('["in_app"]'),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  template_key VARCHAR(60),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'system',
  related_entity_type VARCHAR(50),
  related_entity_id INT,
  is_read BOOLEAN DEFAULT FALSE,
  sent_via JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INT,
  old_values JSON,
  new_values JSON,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
-- DESIGN PRODUCTION WORKFLOW (Phase 8)
-- One design request per approved booking: admin assigns a designer + sends a brief,
-- designer submits samples, admin picks one for the customer to approve, then admin
-- marks the physical flex deployed at the place.
-- ============================================================
CREATE TABLE IF NOT EXISTS design_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  place_id INT NOT NULL,
  admin_id INT NOT NULL,
  designer_id INT,
  brief_content TEXT,
  brief_colors JSON,
  main_content VARCHAR(200),
  sub_content VARCHAR(300),
  status ENUM('assigned', 'samples_submitted', 'sample_selected', 'customer_approved', 'customer_rejected', 'deployed') DEFAULT 'assigned',
  customer_feedback TEXT,
  deployed_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (place_id) REFERENCES owner_places(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (designer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Both admin's brief reference photos and the designer's submitted samples live here,
-- distinguished by `role` — same shape, same upload pipeline (mirrors place_images).
CREATE TABLE IF NOT EXISTS design_assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  design_request_id INT NOT NULL,
  uploaded_by INT NOT NULL,
  role ENUM('brief_photo', 'sample') NOT NULL,
  slot ENUM('main_photo', 'sub_photo', 'logo'),
  image_url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500),
  notes VARCHAR(300),
  is_selected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (design_request_id) REFERENCES design_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX idx_design_requests_designer ON design_requests(designer_id, status);
CREATE INDEX idx_design_requests_status ON design_requests(status);
CREATE INDEX idx_design_assets_request ON design_assets(design_request_id, role);
CREATE INDEX idx_places_city_type_status ON owner_places(city_id, flexie_type_id, status);
CREATE INDEX idx_places_latlng ON owner_places(latitude, longitude);
CREATE INDEX idx_places_owner ON owner_places(owner_id);
CREATE INDEX idx_place_images_place ON place_images(place_id);
CREATE INDEX idx_blocked_dates_place ON place_blocked_dates(place_id, start_date, end_date);
CREATE INDEX idx_bookings_place_dates ON bookings(place_id, start_date, end_date);
CREATE INDEX idx_bookings_customer_status ON bookings(customer_id, status);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payouts_owner_status ON owner_payouts(owner_id, status);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_states_country ON states(country_id);
CREATE INDEX idx_cities_state ON cities(state_id);
CREATE INDEX idx_areas_city ON areas(city_id);
