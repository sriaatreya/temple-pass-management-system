import Database, { Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(__dirname, '../../data/temple_pass.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db: DatabaseType = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);

  // Seed default super admin if not exists
  const existingAdmin = db.prepare('SELECT id FROM users WHERE role = ?').get('super_admin');
  if (!existingAdmin) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(
      'INSERT INTO users (phone, password_hash, name, role) VALUES (?, ?, ?, ?)'
    ).run('9999999999', hash, 'Super Admin', 'super_admin');
    console.log('Default super admin created: phone=9999999999, password=admin123');
  }

  // Seed default pass settings if not exists
  const settings = db.prepare('SELECT id FROM pass_settings').all();
  if (settings.length === 0) {
    const stmt = db.prepare(
      'INSERT INTO pass_settings (setting_type, header_bg_color, footer_bg_color, header_text_color, footer_text_color) VALUES (?, ?, ?, ?, ?)'
    );
    stmt.run('duty_pass', '#1e40af', '#1e40af', '#ffffff', '#ffffff');
    stmt.run('vehicle_pass', '#065f46', '#065f46', '#ffffff', '#ffffff');
    stmt.run('children_tag', '#7c2d12', '#7c2d12', '#ffffff', '#ffffff');
    console.log('Default pass settings created');
  }
}

export default db;
