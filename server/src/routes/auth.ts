import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/database';
import { AuthRequest, authenticate, generateToken, requireSuperAdmin, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// Login
router.post('/login', (req: AuthRequest, res: Response): void => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    res.status(400).json({ error: 'Phone and password are required' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE phone = ? AND is_active = 1').get(phone) as any;
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  if (!bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const token = generateToken({
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
  });

  res.json({
    token,
    user: {
      id: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role,
    },
  });
});

// Get current user profile
router.get('/me', authenticate, (req: AuthRequest, res: Response): void => {
  res.json({ user: req.user });
});

// Create user (super_admin/admin only)
router.post('/users', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { phone, password, name, role } = req.body;

  if (!phone || !password || !name) {
    res.status(400).json({ error: 'Phone, password, and name are required' });
    return;
  }

  // Only super_admin can create admin users
  if (role === 'admin' && req.user?.role !== 'super_admin') {
    res.status(403).json({ error: 'Only super admin can create admin users' });
    return;
  }

  if (role === 'super_admin') {
    res.status(403).json({ error: 'Cannot create super admin users' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone);
  if (existing) {
    res.status(409).json({ error: 'Phone number already registered' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (phone, password_hash, name, role) VALUES (?, ?, ?, ?)'
  ).run(phone, hash, name, role || 'user');

  res.status(201).json({
    id: result.lastInsertRowid,
    phone,
    name,
    role: role || 'user',
  });
});

// List users (admin/super_admin)
router.get('/users', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const users = db.prepare('SELECT id, phone, name, role, is_active, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

// Update user (super_admin only)
router.put('/users/:id', authenticate, requireSuperAdmin, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const { name, role, is_active, password } = req.body;

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  if (password) {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hash, id);
  }

  if (name !== undefined || role !== undefined || is_active !== undefined) {
    const updates: string[] = [];
    const values: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); values.push(name); }
    if (role !== undefined) { updates.push('role = ?'); values.push(role); }
    if (is_active !== undefined) { updates.push('is_active = ?'); values.push(is_active ? 1 : 0); }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  }

  res.json({ message: 'User updated successfully' });
});

export default router;
