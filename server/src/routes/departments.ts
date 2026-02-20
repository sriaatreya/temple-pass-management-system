import { Router, Response } from 'express';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// List departments
router.get('/', authenticate, (req: AuthRequest, res: Response): void => {
  const departments = db.prepare('SELECT * FROM departments WHERE is_active = 1 ORDER BY name').all();
  res.json({ departments });
});

// Create department (admin/super_admin)
router.post('/', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { name, description } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Department name is required' });
    return;
  }

  try {
    const result = db.prepare('INSERT INTO departments (name, description) VALUES (?, ?)').run(name, description || null);
    res.status(201).json({ id: result.lastInsertRowid, name, description });
  } catch (err: any) {
    if (err.message?.includes('UNIQUE')) {
      res.status(409).json({ error: 'Department already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create department' });
    }
  }
});

// Update department (admin/super_admin)
router.put('/:id', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const { name, description, is_active } = req.body;

  const dept = db.prepare('SELECT id FROM departments WHERE id = ?').get(id);
  if (!dept) {
    res.status(404).json({ error: 'Department not found' });
    return;
  }

  const updates: string[] = [];
  const values: any[] = [];
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (description !== undefined) { updates.push('description = ?'); values.push(description); }
  if (is_active !== undefined) { updates.push('is_active = ?'); values.push(is_active ? 1 : 0); }
  values.push(id);

  db.prepare(`UPDATE departments SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ message: 'Department updated' });
});

// Delete department (admin/super_admin)
router.delete('/:id', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare('UPDATE departments SET is_active = 0 WHERE id = ?').run(id);
  res.json({ message: 'Department deactivated' });
});

export default router;
