import { Router, Response } from 'express';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

router.get('/summary', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();

    const dp = await pool.request().query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status IN ('issued','printed') THEN 1 ELSE 0 END) as issued,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status='printed' THEN 1 ELSE 0 END) as printed
      FROM duty_pass_registrations
    `);

    const vp = await pool.request().query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status IN ('issued','printed') THEN 1 ELSE 0 END) as issued,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending
      FROM vehicle_pass_registrations
    `);

    const ct = await pool.request().query(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status='assigned' THEN 1 ELSE 0 END) as assigned,
        SUM(CASE WHEN status='verified' THEN 1 ELSE 0 END) as verified,
        SUM(CASE WHEN status='unassigned' THEN 1 ELSE 0 END) as remaining
      FROM children_tags
    `);

    const d = dp.recordset[0];
    const v = vp.recordset[0];
    const c = ct.recordset[0];

    res.json({
      duty_pass: { registration_total: d.total, issued_total: d.issued, pending: d.pending, printed: d.printed },
      vehicle_pass: { registration_total: v.total, issued_total: v.issued, pending: v.pending },
      children_tag: { registration_total: c.total, assigned_total: c.assigned, verified_total: c.verified, remaining: c.remaining },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

router.get('/analysis', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { from_date, to_date } = req.query;
  if (!from_date || !to_date) return res.status(400).json({ error: 'from_date and to_date required' });

  try {
    const pool = getPool();
    const duty = await pool.request().input('from', from_date).input('to', to_date).query(`
      SELECT CAST(created_at AS DATE) as date, COUNT(*) as count, status
      FROM duty_pass_registrations WHERE CAST(created_at AS DATE) BETWEEN @from AND @to
      GROUP BY CAST(created_at AS DATE), status ORDER BY date
    `);
    const vehicle = await pool.request().input('from', from_date).input('to', to_date).query(`
      SELECT CAST(created_at AS DATE) as date, COUNT(*) as count, status
      FROM vehicle_pass_registrations WHERE CAST(created_at AS DATE) BETWEEN @from AND @to
      GROUP BY CAST(created_at AS DATE), status ORDER BY date
    `);
    const children = await pool.request().input('from', from_date).input('to', to_date).query(`
      SELECT CAST(assigned_at AS DATE) as date, COUNT(*) as count
      FROM children_tags WHERE status!='unassigned' AND CAST(assigned_at AS DATE) BETWEEN @from AND @to
      GROUP BY CAST(assigned_at AS DATE) ORDER BY date
    `);

    res.json({ duty_pass: duty.recordset, vehicle_pass: vehicle.recordset, children_tag: children.recordset });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.get('/report/abstract', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { from_date, to_date, from_transaction, to_transaction } = req.query;
  try {
    const pool = getPool();
    let query = `
      SELECT COUNT(*) as total,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status='issued' THEN 1 ELSE 0 END) as issued,
        SUM(CASE WHEN status='printed' THEN 1 ELSE 0 END) as printed
      FROM duty_pass_registrations WHERE 1=1
    `;
    const request = pool.request();
    if (from_date) { query += ' AND CAST(created_at AS DATE)>=@from'; request.input('from', from_date); }
    if (to_date) { query += ' AND CAST(created_at AS DATE)<=@to'; request.input('to', to_date); }
    if (from_transaction) { query += ' AND transaction_id>=@ftxn'; request.input('ftxn', from_transaction); }
    if (to_transaction) { query += ' AND transaction_id<=@ttxn'; request.input('ttxn', to_transaction); }

    const result = await request.query(query);
    res.json({ report_type: 'abstract', from_date, to_date, duty_pass: result.recordset[0] });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.get('/report/detail', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { from_date, to_date, entity_type = 'duty_pass', status: filterStatus } = req.query;
  try {
    const pool = getPool();
    let query = '';
    if (entity_type === 'duty_pass') {
      query = `SELECT dpr.*, d.name department_name, dp.name duty_point_name FROM duty_pass_registrations dpr
        LEFT JOIN departments d ON dpr.department_id=d.id LEFT JOIN duty_points dp ON dpr.duty_point_id=dp.id WHERE 1=1`;
    } else if (entity_type === 'vehicle_pass') {
      query = `SELECT vpr.*, d.name department_name FROM vehicle_pass_registrations vpr LEFT JOIN departments d ON vpr.department_id=d.id WHERE 1=1`;
    } else {
      query = 'SELECT * FROM children_tags WHERE 1=1';
    }

    const request = pool.request();
    if (from_date) { query += ' AND CAST(created_at AS DATE)>=@from'; request.input('from', from_date); }
    if (to_date) { query += ' AND CAST(created_at AS DATE)<=@to'; request.input('to', to_date); }
    if (filterStatus) { query += ' AND status=@status'; request.input('status', filterStatus); }
    query += ' ORDER BY created_at DESC';

    const result = await request.query(query);
    res.json({ report_type: 'detail', entity_type, from_date, to_date, total: result.recordset.length, records: result.recordset });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
