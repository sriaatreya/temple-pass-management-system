import { Router, Response } from 'express';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// Dashboard summary
router.get('/summary', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  // Duty Pass stats
  const dutyTotal = (db.prepare('SELECT COUNT(*) as count FROM duty_pass_registrations').get() as any).count;
  const dutyIssued = (db.prepare("SELECT COUNT(*) as count FROM duty_pass_registrations WHERE status IN ('issued', 'printed')").get() as any).count;
  const dutyPending = (db.prepare("SELECT COUNT(*) as count FROM duty_pass_registrations WHERE status = 'pending'").get() as any).count;
  const dutyPrinted = (db.prepare("SELECT COUNT(*) as count FROM duty_pass_registrations WHERE status = 'printed'").get() as any).count;

  // Vehicle Pass stats
  const vehicleTotal = (db.prepare('SELECT COUNT(*) as count FROM vehicle_pass_registrations').get() as any).count;
  const vehicleIssued = (db.prepare("SELECT COUNT(*) as count FROM vehicle_pass_registrations WHERE status IN ('issued', 'printed')").get() as any).count;
  const vehiclePending = (db.prepare("SELECT COUNT(*) as count FROM vehicle_pass_registrations WHERE status = 'pending'").get() as any).count;

  // Children Tag stats
  const childrenTotal = (db.prepare('SELECT COUNT(*) as count FROM children_tags').get() as any).count;
  const childrenAssigned = (db.prepare("SELECT COUNT(*) as count FROM children_tags WHERE status = 'assigned'").get() as any).count;
  const childrenVerified = (db.prepare("SELECT COUNT(*) as count FROM children_tags WHERE status = 'verified'").get() as any).count;
  const childrenRemaining = (db.prepare("SELECT COUNT(*) as count FROM children_tags WHERE status = 'unassigned'").get() as any).count;

  res.json({
    duty_pass: {
      registration_total: dutyTotal,
      issued_total: dutyIssued,
      pending: dutyPending,
      printed: dutyPrinted,
    },
    vehicle_pass: {
      registration_total: vehicleTotal,
      issued_total: vehicleIssued,
      pending: vehiclePending,
    },
    children_tag: {
      registration_total: childrenTotal,
      assigned_total: childrenAssigned,
      verified_total: childrenVerified,
      remaining: childrenRemaining,
    },
  });
});

// Date-wise analysis
router.get('/analysis', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { from_date, to_date } = req.query;

  if (!from_date || !to_date) {
    res.status(400).json({ error: 'from_date and to_date are required' });
    return;
  }

  const dutyByDate = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count, status
    FROM duty_pass_registrations
    WHERE DATE(created_at) BETWEEN ? AND ?
    GROUP BY DATE(created_at), status
    ORDER BY date
  `).all(from_date, to_date);

  const vehicleByDate = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count, status
    FROM vehicle_pass_registrations
    WHERE DATE(created_at) BETWEEN ? AND ?
    GROUP BY DATE(created_at), status
    ORDER BY date
  `).all(from_date, to_date);

  const childrenByDate = db.prepare(`
    SELECT DATE(assigned_at) as date, COUNT(*) as count
    FROM children_tags
    WHERE status != 'unassigned' AND DATE(assigned_at) BETWEEN ? AND ?
    GROUP BY DATE(assigned_at)
    ORDER BY date
  `).all(from_date, to_date);

  res.json({
    duty_pass: dutyByDate,
    vehicle_pass: vehicleByDate,
    children_tag: childrenByDate,
  });
});

// Abstract report
router.get('/report/abstract', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { from_date, to_date, from_transaction, to_transaction } = req.query;

  let dutyQuery = `
    SELECT COUNT(*) as total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
      SUM(CASE WHEN status = 'issued' THEN 1 ELSE 0 END) as issued,
      SUM(CASE WHEN status = 'printed' THEN 1 ELSE 0 END) as printed
    FROM duty_pass_registrations WHERE 1=1
  `;
  const params: any[] = [];

  if (from_date) { dutyQuery += ' AND DATE(created_at) >= ?'; params.push(from_date); }
  if (to_date) { dutyQuery += ' AND DATE(created_at) <= ?'; params.push(to_date); }
  if (from_transaction) { dutyQuery += ' AND transaction_id >= ?'; params.push(from_transaction); }
  if (to_transaction) { dutyQuery += ' AND transaction_id <= ?'; params.push(to_transaction); }

  const dutyAbstract = db.prepare(dutyQuery).get(...params);

  res.json({
    report_type: 'abstract',
    from_date,
    to_date,
    duty_pass: dutyAbstract,
  });
});

// Detail report
router.get('/report/detail', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { from_date, to_date, entity_type = 'duty_pass', status: filterStatus } = req.query;

  let query = '';
  const params: any[] = [];

  if (entity_type === 'duty_pass') {
    query = `
      SELECT dpr.*, d.name as department_name, dp.name as duty_point_name
      FROM duty_pass_registrations dpr
      LEFT JOIN departments d ON dpr.department_id = d.id
      LEFT JOIN duty_points dp ON dpr.duty_point_id = dp.id
      WHERE 1=1
    `;
  } else if (entity_type === 'vehicle_pass') {
    query = `
      SELECT vpr.*, d.name as department_name
      FROM vehicle_pass_registrations vpr
      LEFT JOIN departments d ON vpr.department_id = d.id
      WHERE 1=1
    `;
  } else {
    query = 'SELECT * FROM children_tags WHERE 1=1';
  }

  if (from_date) { query += ' AND DATE(created_at) >= ?'; params.push(from_date); }
  if (to_date) { query += ' AND DATE(created_at) <= ?'; params.push(to_date); }
  if (filterStatus) { query += ' AND status = ?'; params.push(filterStatus); }

  query += ' ORDER BY created_at DESC';

  const records = db.prepare(query).all(...params);

  res.json({
    report_type: 'detail',
    entity_type,
    from_date,
    to_date,
    total: records.length,
    records,
  });
});

export default router;
