import { Router, Response } from 'express';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

function generateTransactionId(): string {
  const date = new Date();
  const prefix = 'DP';
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
}

// Register duty pass (public endpoint for employee registration)
router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, phone, department_id, designation } = req.body;

  if (!name || !phone || !department_id) {
    res.status(400).json({ error: 'Name, phone, and department are required' });
    return;
  }

  const dept = db.prepare('SELECT id FROM departments WHERE id = ? AND is_active = 1').get(department_id);
  if (!dept) {
    res.status(404).json({ error: 'Department not found' });
    return;
  }

  const transactionId = generateTransactionId();
  const qrData = JSON.stringify({ type: 'duty_pass', txn: transactionId, name, phone });
  const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });

  const result = db.prepare(`
    INSERT INTO duty_pass_registrations (transaction_id, name, phone, department_id, designation, qr_code_data, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `).run(transactionId, name, phone, department_id, designation || null, qrCodeDataUrl);

  // Log for WhatsApp message (placeholder - would integrate with WhatsApp API)
  console.log(`[WhatsApp] Send QR code to ${phone} - Transaction: ${transactionId}`);

  res.status(201).json({
    message: 'Registration submitted successfully. You will receive a WhatsApp message with QR code and transaction ID.',
    transaction_id: transactionId,
    id: result.lastInsertRowid,
    qr_code: qrCodeDataUrl,
  });
});

// List registrations (admin/super_admin)
router.get('/', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { status, from_date, to_date, department_id } = req.query;

  let query = `
    SELECT dpr.*, d.name as department_name, dp.name as duty_point_name
    FROM duty_pass_registrations dpr
    LEFT JOIN departments d ON dpr.department_id = d.id
    LEFT JOIN duty_points dp ON dpr.duty_point_id = dp.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (status) { query += ' AND dpr.status = ?'; params.push(status); }
  if (from_date) { query += ' AND DATE(dpr.created_at) >= ?'; params.push(from_date); }
  if (to_date) { query += ' AND DATE(dpr.created_at) <= ?'; params.push(to_date); }
  if (department_id) { query += ' AND dpr.department_id = ?'; params.push(department_id); }

  query += ' ORDER BY dpr.created_at DESC';

  const registrations = db.prepare(query).all(...params);
  res.json({ registrations });
});

// Get single registration
router.get('/:id', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const reg = db.prepare(`
    SELECT dpr.*, d.name as department_name, dp.name as duty_point_name
    FROM duty_pass_registrations dpr
    LEFT JOIN departments d ON dpr.department_id = d.id
    LEFT JOIN duty_points dp ON dpr.duty_point_id = dp.id
    WHERE dpr.id = ?
  `).get(id);

  if (!reg) {
    res.status(404).json({ error: 'Registration not found' });
    return;
  }

  res.json({ registration: reg });
});

// Assign duty point (admin/super_admin)
router.put('/:id/assign', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { duty_point_id } = req.body;

  if (!duty_point_id) {
    res.status(400).json({ error: 'Duty point is required' });
    return;
  }

  const reg = db.prepare('SELECT * FROM duty_pass_registrations WHERE id = ?').get(id) as any;
  if (!reg) {
    res.status(404).json({ error: 'Registration not found' });
    return;
  }

  const point = db.prepare('SELECT * FROM duty_points WHERE id = ? AND is_active = 1').get(duty_point_id) as any;
  if (!point) {
    res.status(404).json({ error: 'Duty point not found' });
    return;
  }

  // Regenerate QR with duty point info
  const qrData = JSON.stringify({
    type: 'duty_pass',
    txn: reg.transaction_id,
    name: reg.name,
    phone: reg.phone,
    duty_point: point.name,
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });

  db.prepare(`
    UPDATE duty_pass_registrations 
    SET duty_point_id = ?, qr_code_data = ?, status = 'approved', approved_by = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(duty_point_id, qrCodeDataUrl, req.user?.id, id);

  res.json({
    message: 'Duty point assigned. Pass data sent to user for printing.',
    transaction_id: reg.transaction_id,
  });
});

// Mark as issued
router.put('/:id/issue', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare(`
    UPDATE duty_pass_registrations 
    SET status = 'issued', issued_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);
  res.json({ message: 'Pass marked as issued' });
});

// Mark as printed
router.put('/:id/print', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare(`
    UPDATE duty_pass_registrations 
    SET status = 'printed', printed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);
  res.json({ message: 'Pass marked as printed' });
});

// Get pass for printing (card format data)
router.get('/:id/print-data', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  const reg = db.prepare(`
    SELECT dpr.*, d.name as department_name, dp.name as duty_point_name
    FROM duty_pass_registrations dpr
    LEFT JOIN departments d ON dpr.department_id = d.id
    LEFT JOIN duty_points dp ON dpr.duty_point_id = dp.id
    WHERE dpr.id = ?
  `).get(id) as any;

  if (!reg) {
    res.status(404).json({ error: 'Registration not found' });
    return;
  }

  const settings = db.prepare('SELECT * FROM pass_settings WHERE setting_type = ?').get('duty_pass');

  res.json({
    registration: reg,
    settings,
    print_format: {
      width: '4in',
      height: '6in',
      orientation: 'portrait',
    },
  });
});

export default router;
