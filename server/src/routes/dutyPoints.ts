import { Router, Response } from 'express';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const { department_id } = req.query;
    let query = `
      SELECT dp.*, d.name as department_name
      FROM duty_points dp JOIN departments d ON dp.department_id=d.id
      WHERE dp.is_active=1
    `;
    const request = pool.request();
    if (department_id) {
      query += ' AND dp.department_id=@dept';
      request.input('dept', department_id);
    }
    query += ' ORDER BY d.name, dp.name';
    const result = await request.query(query);
    res.json({ duty_points: result.recordset });
  } catch { res.status(500).json({ error: 'Failed to load duty points' }); }
});

router.post('/', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { name, department_id, location, description } = req.body;
  if (!name || !department_id) return res.status(400).json({ error: 'Name and department_id are required' });

  try {
    const pool = getPool();
    const dept = await pool.request().input('id', department_id).query('SELECT id FROM departments WHERE id=@id AND is_active=1');
    if (dept.recordset.length === 0) return res.status(404).json({ error: 'Department not found' });

    const result = await pool.request()
      .input('name', name).input('dept', department_id).input('loc', location || null).input('desc', description || null)
      .query('INSERT INTO duty_points (name,department_id,location,description) OUTPUT INSERTED.id VALUES (@name,@dept,@loc,@desc)');

    res.status(201).json({ id: result.recordset[0].id, name, department_id, location, description });
  } catch { res.status(500).json({ error: 'Failed to create duty point' }); }
});

router.put('/:id', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, department_id, location, description, is_active } = req.body;

  try {
    const pool = getPool();
    const updates: string[] = [];
    const request = pool.request().input('id', id);
    if (name !== undefined) { updates.push('name=@name'); request.input('name', name); }
    if (department_id !== undefined) { updates.push('department_id=@dept'); request.input('dept', department_id); }
    if (location !== undefined) { updates.push('location=@loc'); request.input('loc', location); }
    if (description !== undefined) { updates.push('description=@desc'); request.input('desc', description); }
    if (is_active !== undefined) { updates.push('is_active=@active'); request.input('active', is_active ? 1 : 0); }
    if (updates.length === 0) return res.json({ message: 'Nothing to update' });

    await request.query(`UPDATE duty_points SET ${updates.join(',')} WHERE id=@id`);
    res.json({ message: 'Duty point updated' });
  } catch { res.status(500).json({ error: 'Failed to update' }); }
});

router.delete('/:id', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    await pool.request().input('id', req.params.id).query('UPDATE duty_points SET is_active=0 WHERE id=@id');
    res.json({ message: 'Duty point deactivated' });
  } catch { res.status(500).json({ error: 'Failed to delete' }); }
});

export default router;
