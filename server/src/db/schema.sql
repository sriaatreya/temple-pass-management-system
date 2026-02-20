-- Temple Pass Management System Database Schema

-- Users table (Super Admin, Admin, User roles)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone VARCHAR(15) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK(role IN ('super_admin', 'admin', 'user')),
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Departments table (managed by super_admin/admin)
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Duty Points table (managed by super_admin/admin)
CREATE TABLE IF NOT EXISTS duty_points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  department_id INTEGER NOT NULL,
  location VARCHAR(255),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- Pass Settings (header/footer images, colors - super admin only)
CREATE TABLE IF NOT EXISTS pass_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_type VARCHAR(50) NOT NULL, -- 'duty_pass', 'vehicle_pass', 'children_tag'
  header_image_path VARCHAR(500),
  footer_image_path VARCHAR(500),
  signature_image_path VARCHAR(500),
  header_bg_color VARCHAR(20) DEFAULT '#1e40af',
  footer_bg_color VARCHAR(20) DEFAULT '#1e40af',
  header_text_color VARCHAR(20) DEFAULT '#ffffff',
  footer_text_color VARCHAR(20) DEFAULT '#ffffff',
  card_bg_color VARCHAR(20) DEFAULT '#ffffff',
  card_text_color VARCHAR(20) DEFAULT '#000000',
  updated_by INTEGER,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

-- Duty Pass Registrations
CREATE TABLE IF NOT EXISTS duty_pass_registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  department_id INTEGER NOT NULL,
  designation VARCHAR(100),
  photo_path VARCHAR(500),
  duty_point_id INTEGER,
  qr_code_data TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'issued', 'printed')),
  registered_by INTEGER,
  approved_by INTEGER,
  issued_at DATETIME,
  printed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (duty_point_id) REFERENCES duty_points(id),
  FOREIGN KEY (registered_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Vehicle Pass Registrations
CREATE TABLE IF NOT EXISTS vehicle_pass_registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id VARCHAR(50) NOT NULL UNIQUE,
  vehicle_number VARCHAR(20) NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  department_id INTEGER NOT NULL,
  vehicle_type VARCHAR(50),
  purpose TEXT,
  qr_code_data TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'issued', 'printed')),
  registered_by INTEGER,
  approved_by INTEGER,
  issued_at DATETIME,
  printed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (registered_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Children Tags (pre-generated 1 to 50000)
CREATE TABLE IF NOT EXISTS children_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tag_number INTEGER NOT NULL UNIQUE,
  qr_code_data TEXT,
  child_name VARCHAR(100),
  father_name VARCHAR(100),
  mobile_number VARCHAR(15),
  state VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'unassigned' CHECK(status IN ('unassigned', 'assigned', 'verified')),
  assigned_at DATETIME,
  verified_at DATETIME,
  verified_by INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (verified_by) REFERENCES users(id)
);

-- Audit log
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  details TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_duty_pass_status ON duty_pass_registrations(status);
CREATE INDEX IF NOT EXISTS idx_duty_pass_transaction ON duty_pass_registrations(transaction_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_pass_status ON vehicle_pass_registrations(status);
CREATE INDEX IF NOT EXISTS idx_vehicle_pass_transaction ON vehicle_pass_registrations(transaction_id);
CREATE INDEX IF NOT EXISTS idx_children_tag_number ON children_tags(tag_number);
CREATE INDEX IF NOT EXISTS idx_children_tag_status ON children_tags(status);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id);
