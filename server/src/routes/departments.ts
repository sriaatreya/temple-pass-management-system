import { Router, Response } from 'express';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().query('SELECT * FROM departments WHERE is_active=1 ORDER BY name');
    res.json({ departments: result.recordset });
  } catch { res.status(500).json({ error: 'Failed to load departments' }); }
});

router.post('/', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Department name is required' });

  try {
    const pool = getPool();
    const result = await pool.request()
      .input('name', name).input('desc', description || null)
      .query('INSERT INTO departments (name,description) OUTPUT INSERTED.id VALUES (@name,@desc)');
    res.status(201).json({ id: result.recordset[0].id, name, description });
  } catch (err: any) {
    if (err.message?.includes('UNIQUE') || err.message?.includes('duplicate')) {
      res.status(409).json({ error: 'Department already exists' });
    } else { res.status(500).json({ error: 'Failed to create department' }); }
  }
});

router.put('/:id', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, description, is_active } = req.body;

  try {
    const pool = getPool();
    const updates: string[] = [];
    const request = pool.request().input('id', id);
    if (name !== undefined) { updates.push('name=@name'); request.input('name', name); }
    if (description !== undefined) { updates.push('description=@desc'); request.input('desc', description); }
    if (is_active !== undefined) { updates.push('is_active=@active'); request.input('active', is_active ? 1 : 0); }
    if (updates.length === 0) return res.json({ message: 'Nothing to update' });

    await request.query(`UPDATE departments SET ${updates.join(',')} WHERE id=@id`);
    res.json({ message: 'Department updated' });
  } catch { res.status(500).json({ error: 'Failed to update' }); }
});

router.delete('/:id', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    await pool.request().input('id', req.params.id).query('UPDATE departments SET is_active=0 WHERE id=@id');
    res.json({ message: 'Department deactivated' });
  } catch { res.status(500).json({ error: 'Failed to delete' }); }
});

export default router;
