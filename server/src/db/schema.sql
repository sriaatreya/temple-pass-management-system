-- Temple Pass Management System - SQL Server Schema
-- Database: temple_passdb

-- Users table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
CREATE TABLE users (
  id INT IDENTITY(1,1) PRIMARY KEY,
  phone VARCHAR(15) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK(role IN ('super_admin','admin','user')),
  is_active BIT NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE()
);

-- Departments
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='departments' AND xtype='U')
CREATE TABLE departments (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description NVARCHAR(MAX),
  is_active BIT NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE()
);

-- Duty Points
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='duty_points' AND xtype='U')
CREATE TABLE duty_points (
  id INT IDENTITY(1,1) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  department_id INT NOT NULL,
  location VARCHAR(255),
  description NVARCHAR(MAX),
  is_active BIT NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- Pass Settings (header/footer images, colors)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='pass_settings' AND xtype='U')
CREATE TABLE pass_settings (
  id INT IDENTITY(1,1) PRIMARY KEY,
  setting_type VARCHAR(50) NOT NULL,
  header_image_path VARCHAR(500),
  footer_image_path VARCHAR(500),
  signature_image_path VARCHAR(500),
  header_bg_color VARCHAR(20) DEFAULT '#1e40af',
  footer_bg_color VARCHAR(20) DEFAULT '#1e40af',
  header_text_color VARCHAR(20) DEFAULT '#ffffff',
  footer_text_color VARCHAR(20) DEFAULT '#ffffff',
  card_bg_color VARCHAR(20) DEFAULT '#ffffff',
  card_text_color VARCHAR(20) DEFAULT '#000000',
  updated_by INT,
  updated_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (updated_by) REFERENCES users(id)
);

-- Duty Pass Registrations
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='duty_pass_registrations' AND xtype='U')
CREATE TABLE duty_pass_registrations (
  id INT IDENTITY(1,1) PRIMARY KEY,
  transaction_id VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  department_id INT NOT NULL,
  designation VARCHAR(100),
  photo_path VARCHAR(500),
  duty_point_id INT,
  qr_code_data NVARCHAR(MAX),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','issued','printed')),
  registered_by INT,
  approved_by INT,
  issued_at DATETIME,
  printed_at DATETIME,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (duty_point_id) REFERENCES duty_points(id),
  FOREIGN KEY (registered_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Vehicle Pass Registrations
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='vehicle_pass_registrations' AND xtype='U')
CREATE TABLE vehicle_pass_registrations (
  id INT IDENTITY(1,1) PRIMARY KEY,
  transaction_id VARCHAR(50) NOT NULL UNIQUE,
  vehicle_number VARCHAR(20) NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  department_id INT NOT NULL,
  vehicle_type VARCHAR(50),
  purpose NVARCHAR(MAX),
  qr_code_data NVARCHAR(MAX),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','issued','printed')),
  registered_by INT,
  approved_by INT,
  issued_at DATETIME,
  printed_at DATETIME,
  created_at DATETIME DEFAULT GETDATE(),
  updated_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (registered_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Children Tags
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='children_tags' AND xtype='U')
CREATE TABLE children_tags (
  id INT IDENTITY(1,1) PRIMARY KEY,
  tag_number INT NOT NULL UNIQUE,
  qr_code_data NVARCHAR(MAX),
  child_name VARCHAR(100),
  father_name VARCHAR(100),
  mobile_number VARCHAR(15),
  state VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'unassigned' CHECK(status IN ('unassigned','assigned','verified')),
  assigned_at DATETIME,
  verified_at DATETIME,
  verified_by INT,
  created_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (verified_by) REFERENCES users(id)
);

-- Audit Log
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='audit_log' AND xtype='U')
CREATE TABLE audit_log (
  id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INT,
  details NVARCHAR(MAX),
  created_at DATETIME DEFAULT GETDATE(),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
