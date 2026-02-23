import { connectDB, getPool } from './db';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

async function migrate() {
  await connectDB();
  const pool = getPool();

  // Run schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  // Split by GO or semicolons and run each statement
  const statements = schema
    .split(/\n\n/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  for (const stmt of statements) {
    try {
      await pool.request().query(stmt);
    } catch (err: any) {
      // Ignore "already exists" errors
      if (!err.message?.includes('already exists') && !err.message?.includes('There is already')) {
        console.error('Migration error:', err.message);
      }
    }
  }

  console.log('Schema migration complete');

  // Seed super admin
  const existing = await pool.request()
    .query("SELECT id FROM users WHERE role='super_admin'");

  if (existing.recordset.length === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    await pool.request()
      .input('phone', '9999999999')
      .input('hash', hash)
      .input('name', 'Super Admin')
      .input('role', 'super_admin')
      .query("INSERT INTO users (phone,password_hash,name,role) VALUES (@phone,@hash,@name,@role)");
    console.log('Default super admin created: phone=9999999999, password=admin123');
  }

  // Seed pass settings
  const settings = await pool.request().query('SELECT id FROM pass_settings');
  if (settings.recordset.length === 0) {
    for (const type of ['duty_pass', 'vehicle_pass', 'children_tag']) {
      await pool.request()
        .input('type', type)
        .query("INSERT INTO pass_settings (setting_type) VALUES (@type)");
    }
    console.log('Default pass settings created');
  }

  console.log('Migration complete');
  process.exit(0);
}

migrate().catch((err) => { console.error(err); process.exit(1); });
