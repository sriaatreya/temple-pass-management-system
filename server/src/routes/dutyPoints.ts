import { Router, Response } from 'express';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// List duty points
router.get('/', authenticate, (req: AuthRequest, res: Response): void => {
  const { department_id } = req.query;
  let query = `
    SELECT dp.*, d.name as department_name 
    FROM duty_points dp 
    JOIN departments d ON dp.department_id = d.id 
    WHERE dp.is_active = 1
  `;
  const params: any[] = [];

  if (department_id) {
    query += ' AND dp.department_id = ?';
    params.push(department_id);
  }

  query += ' ORDER BY d.name, dp.name';
  const points = db.prepare(query).all(...params);
  res.json({ duty_points: points });
});

// Create duty point (admin/super_admin only)
router.post('/', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { name, department_id, location, description } = req.body;

  if (!name || !department_id) {
    res.status(400).json({ error: 'Name and department_id are required' });
    return;
  }

  const dept = db.prepare('SELECT id FROM departments WHERE id = ? AND is_active = 1').get(department_id);
  if (!dept) {
    res.status(404).json({ error: 'Department not found' });
    return;
  }

  const result = db.prepare(
    'INSERT INTO duty_points (name, department_id, location, description) VALUES (?, ?, ?, ?)'
  ).run(name, department_id, location || null, description || null);

  res.status(201).json({
    id: result.lastInsertRowid,
    name,
    department_id,
    location,
    description,
  });
});

// Update duty point (admin/super_admin)
router.put('/:id', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const { name, department_id, location, description, is_active } = req.body;

  const point = db.prepare('SELECT id FROM duty_points WHERE id = ?').get(id);
  if (!point) {
    res.status(404).json({ error: 'Duty point not found' });
    return;
  }

  const updates: string[] = [];
  const values: any[] = [];
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (department_id !== undefined) { updates.push('department_id = ?'); values.push(department_id); }
  if (location !== undefined) { updates.push('location = ?'); values.push(location); }
  if (description !== undefined) { updates.push('description = ?'); values.push(description); }
  if (is_active !== undefined) { updates.push('is_active = ?'); values.push(is_active ? 1 : 0); }
  values.push(id);

  db.prepare(`UPDATE duty_points SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ message: 'Duty point updated' });
});

// Delete duty point (admin/super_admin)
router.delete('/:id', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare('UPDATE duty_points SET is_active = 0 WHERE id = ?').run(id);
  res.json({ message: 'Duty point deactivated' });
});

export default router;
