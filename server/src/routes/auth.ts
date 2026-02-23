import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, generateToken, requireSuperAdmin, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// Login
router.post('/login', async (req: AuthRequest, res: Response) => {
  const { phone, password } = req.body;
  if (!phone || !password) return res.status(400).json({ error: 'Phone and password are required' });

  try {
    const pool = getPool();
    const result = await pool.request()
      .input('phone', phone)
      .query('SELECT * FROM users WHERE phone=@phone AND is_active=1');

    const user = result.recordset[0];
    if (!user) return res.status(401).json({ message: 'Mobile number not registered or password incorrect' });
    if (!bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ message: 'Mobile number not registered or password incorrect' });

    const token = generateToken({ id: user.id, phone: user.phone, name: user.name, role: user.role });

    res.json({
      token,
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
router.get('/me', authenticate, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// Create user (admin/super_admin)
router.post('/users', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { phone, password, name, role } = req.body;
  if (!phone || !password || !name) return res.status(400).json({ error: 'Phone, password, and name are required' });
  if (role === 'admin' && req.user?.role !== 'super_admin') return res.status(403).json({ error: 'Only super admin can create admin users' });
  if (role === 'super_admin') return res.status(403).json({ error: 'Cannot create super admin users' });

  try {
    const pool = getPool();
    const existing = await pool.request().input('phone', phone).query('SELECT id FROM users WHERE phone=@phone');
    if (existing.recordset.length > 0) return res.status(409).json({ error: 'Phone number already registered' });

    const hash = bcrypt.hashSync(password, 10);
    const result = await pool.request()
      .input('phone', phone).input('hash', hash).input('name', name).input('role', role || 'user')
      .query('INSERT INTO users (phone,password_hash,name,role) OUTPUT INSERTED.id VALUES (@phone,@hash,@name,@role)');

    res.status(201).json({ id: result.recordset[0].id, phone, name, role: role || 'user' });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// List users
router.get('/users', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().query('SELECT id,phone,name,role,is_active,created_at FROM users ORDER BY created_at DESC');
    res.json({ users: result.recordset });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// Update user (super_admin)
router.put('/users/:id', authenticate, requireSuperAdmin, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, role, is_active, password } = req.body;

  try {
    const pool = getPool();
    const user = await pool.request().input('id', id).query('SELECT id FROM users WHERE id=@id');
    if (user.recordset.length === 0) return res.status(404).json({ error: 'User not found' });

    if (password) {
      const hash = bcrypt.hashSync(password, 10);
      await pool.request().input('hash', hash).input('id', id)
        .query('UPDATE users SET password_hash=@hash, updated_at=GETDATE() WHERE id=@id');
    }

    const updates: string[] = [];
    const request = pool.request().input('id', id);
    if (name !== undefined) { updates.push('name=@name'); request.input('name', name); }
    if (role !== undefined) { updates.push('role=@role'); request.input('role', role); }
    if (is_active !== undefined) { updates.push('is_active=@active'); request.input('active', is_active ? 1 : 0); }

    if (updates.length > 0) {
      updates.push('updated_at=GETDATE()');
      await request.query(`UPDATE users SET ${updates.join(',')} WHERE id=@id`);
    }

    res.json({ message: 'User updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

export default router;
