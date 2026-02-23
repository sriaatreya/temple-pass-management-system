import { Router, Response } from 'express';
import QRCode from 'qrcode';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

/* ---- QR directory ---- */
const qrDir = path.join(__dirname, '../../uploads/qr');
if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });

/* ---- Photo upload setup ---- */
const photoDir = path.join(__dirname, '../../uploads/photo');
if (!fs.existsSync(photoDir)) fs.mkdirSync(photoDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, photoDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + path.extname(file.originalname);
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

/* ---- Transaction ID ---- */
function generateTransactionId(): string {
  const date = new Date();
  const prefix = 'DP';
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
}

/* ==========================================================
   REGISTER DUTY PASS (PUBLIC - with photo upload)
========================================================== */
router.post('/register', upload.single('photo'), async (req: AuthRequest, res: Response): Promise<void> => {
  const { name, phone, department_id, designation } = req.body;

  if (!name || !phone || !department_id) {
    res.status(400).json({ error: 'Name, phone, and department are required' });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: 'Photo is required' });
    return;
  }

  const dept = db.prepare('SELECT id FROM departments WHERE id = ? AND is_active = 1').get(department_id);
  if (!dept) {
    res.status(404).json({ error: 'Department not found' });
    return;
  }

  const transactionId = generateTransactionId();
  const qrData = JSON.stringify({ type: 'duty_pass', txn: transactionId, name, phone });

  // Save QR as file
  const qrFile = `${transactionId}.png`;
  const qrPath = path.join(qrDir, qrFile);
  await QRCode.toFile(qrPath, qrData);

  // Base64 for frontend
  const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });
  const photoPath = req.file.filename;

  const result = db.prepare(`
    INSERT INTO duty_pass_registrations 
    (transaction_id, name, phone, department_id, designation, qr_code_data, photo_path, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(transactionId, name, phone, department_id, designation || null, qrCodeDataUrl, photoPath);

  // WhatsApp placeholder
  console.log(`[WhatsApp] Send QR code to ${phone} - Transaction: ${transactionId}`);

  res.status(201).json({
    success: true,
    message: 'Registration submitted successfully. You will receive a WhatsApp message with QR code and transaction ID.',
    id: result.lastInsertRowid,
    transaction_id: transactionId,
    qr_code: qrCodeDataUrl,
  });
});

/* ==========================================================
   LIST REGISTRATIONS (admin/super_admin)
========================================================== */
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

  // Add photo URL to each registration
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const enriched = (registrations as any[]).map((r: any) => ({
    ...r,
    photo_url: r.photo_path ? `${baseUrl}/uploads/photo/${r.photo_path}` : null,
  }));

  res.json({ registrations: enriched });
});

/* ==========================================================
   GET SINGLE REGISTRATION (with photo URL)
========================================================== */
router.get('/:id', authenticate, (req: AuthRequest, res: Response): void => {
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

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.json({
    registration: reg,
    photo_url: reg.photo_path ? `${baseUrl}/uploads/photo/${reg.photo_path}` : null,
  });
});

/* ==========================================================
   ASSIGN DUTY POINT (admin/super_admin)
   Workflow: pending -> approved (duty point assigned)
========================================================== */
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

  // Save updated QR file
  const qrFile = `${reg.transaction_id}.png`;
  const qrPath = path.join(qrDir, qrFile);
  await QRCode.toFile(qrPath, qrData);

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

/* ==========================================================
   ISSUE PASS (admin/super_admin)
   Workflow: approved -> issued (WhatsApp notification sent)
========================================================== */
router.put('/:id/issue', authenticate, requireAdminOrAbove, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;

  const reg = db.prepare('SELECT phone, transaction_id FROM duty_pass_registrations WHERE id = ?').get(id) as any;

  db.prepare(`
    UPDATE duty_pass_registrations 
    SET status = 'issued', issued_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  if (reg) {
    console.log(`[WhatsApp] Send to ${reg.phone} - Pass Issued ${reg.transaction_id}`);
    // integrate WhatsApp API here
  }

  res.json({ message: 'Pass issued. User can now print the pass.' });
});

/* ==========================================================
   MARK AS PRINTED (user prints the pass)
   Workflow: issued -> printed
========================================================== */
router.put('/:id/print', authenticate, (req: AuthRequest, res: Response): void => {
  const { id } = req.params;
  db.prepare(`
    UPDATE duty_pass_registrations 
    SET status = 'printed', printed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);
  res.json({ message: 'Pass marked as printed' });
});

/* ==========================================================
   PRINT DATA (with photo URL for card rendering)
========================================================== */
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
  const baseUrl = `${req.protocol}://${req.get('host')}`;

  res.json({
    registration: reg,
    photo_url: reg.photo_path ? `${baseUrl}/uploads/photo/${reg.photo_path}` : null,
    settings,
    print_format: {
      width: '4in',
      height: '6in',
      orientation: 'portrait',
    },
  });
});

export default router;
