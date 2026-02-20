import { Router, Response } from 'express';
import QRCode from 'qrcode';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

function generateVehicleTransactionId(): string {
  const date = new Date();
  const prefix = 'VP';
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
}

// Register vehicle pass
router.post('/register', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { vehicle_number, owner_name, phone, department_id, vehicle_type, purpose } = req.body;

  if (!vehicle_number || !owner_name || !phone || !department_id) {
    res.status(400).json({ error: 'Vehicle number, owner name, phone, and department are required' });
    return;
  }

  const transactionId = generateVehicleTransactionId();
  const qrData = JSON.stringify({
    type: 'vehicle_pass',
    txn: transactionId,
    vehicle: vehicle_number,
    owner: owner_name,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });

  const result = db.prepare(`
    INSERT INTO vehicle_pass_registrations 
    (transaction_id, vehicle_number, owner_name, phone, department_id, vehicle_type, purpose, qr_code_data, status, registered_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(transactionId, vehicle_number, owner_name, phone, department_id, vehicle_type || null, purpose || null, qrCodeDataUrl, req.user?.id);

  res.status(201).json({
    message: 'Vehicle pass registration submitted',
    transaction_id: transactionId,
    id: result.lastInsertRowid,
    qr_code: qrCodeDataUrl,
  });
});

// List vehicle passes (admin/super_admin)
router.get('/', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { status, from_date, to_date } = req.query;

  let query = `
    SELECT vpr.*, d.name as department_name
    FROM vehicle_pass_registrations vpr
    LEFT JOIN departments d ON vpr.department_id = d.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (status) { query += ' AND vpr.status = ?'; params.push(status); }
  if (from_date) { query += ' AND DATE(vpr.created_at) >= ?'; params.push(from_date); }
  if (to_date) { query += ' AND DATE(vpr.created_at) <= ?'; params.push(to_date); }

  query += ' ORDER BY vpr.created_at DESC';

  const registrations = db.prepare(query).all(...params);
  res.json({ registrations });
});

// Get single vehicle pass
router.get('/:id', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const reg = db.prepare(`
    SELECT vpr.*, d.name as department_name
    FROM vehicle_pass_registrations vpr
    LEFT JOIN departments d ON vpr.department_id = d.id
    WHERE vpr.id = ?
  `).get(id);

  if (!reg) {
    res.status(404).json({ error: 'Vehicle pass not found' });
    return;
  }

  res.json({ registration: reg });
});

// Approve vehicle pass (admin/super_admin)
router.put('/:id/approve', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare(`
    UPDATE vehicle_pass_registrations 
    SET status = 'approved', approved_by = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(req.user?.id, id);
  res.json({ message: 'Vehicle pass approved' });
});

// Mark as printed
router.put('/:id/print', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare(`
    UPDATE vehicle_pass_registrations 
    SET status = 'printed', printed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);
  res.json({ message: 'Vehicle pass marked as printed' });
});

// Get vehicle pass print data (A4/Legal format)
router.get('/:id/print-data', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const reg = db.prepare(`
    SELECT vpr.*, d.name as department_name
    FROM vehicle_pass_registrations vpr
    LEFT JOIN departments d ON vpr.department_id = d.id
    WHERE vpr.id = ?
  `).get(id) as any;

  if (!reg) {
    res.status(404).json({ error: 'Vehicle pass not found' });
    return;
  }

  const settings = db.prepare('SELECT * FROM pass_settings WHERE setting_type = ?').get('vehicle_pass');

  res.json({
    registration: reg,
    settings,
    print_format: {
      size: 'A4',
      orientation: 'portrait',
    },
  });
});

export default router;
