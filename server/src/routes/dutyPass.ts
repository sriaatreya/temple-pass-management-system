import { Router, Response } from 'express';
import QRCode from 'qrcode';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

/* ---- Directories ---- */
const qrDir = path.join('uploads', 'qr');
if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });

const photoDir = path.join('uploads', 'photo');
if (!fs.existsSync(photoDir)) fs.mkdirSync(photoDir, { recursive: true });

/* ---- Photo upload ---- */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, photoDir),
  filename: (_req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

/* ---- Transaction ID ---- */
function generateTransactionId(): string {
  const d = new Date();
  return `DP${d.toISOString().slice(0, 10).replace(/-/g, '')}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
}

/* ========== REGISTER (PUBLIC, with photo) ========== */
router.post('/register', upload.single('photo'), async (req: AuthRequest, res: Response) => {
  const { name, phone, department_id, designation } = req.body;
  if (!name || !phone || !department_id) return res.status(400).json({ error: 'Name, phone, and department are required' });
  if (!req.file) return res.status(400).json({ error: 'Photo required' });

  try {
    const pool = getPool();
    const dept = await pool.request().input('id', department_id).query('SELECT id FROM departments WHERE id=@id AND is_active=1');
    if (dept.recordset.length === 0) return res.status(404).json({ error: 'Department not found' });

    const transactionId = generateTransactionId();
    const qrData = JSON.stringify({ type: 'duty_pass', txn: transactionId, name, phone });

    // Save QR file + base64
    await QRCode.toFile(path.join(qrDir, `${transactionId}.png`), qrData);
    const qrCode = await QRCode.toDataURL(qrData);

    const photoPath = req.file.filename;

    const result = await pool.request()
      .input('txn', transactionId).input('name', name).input('phone', phone)
      .input('dept', department_id).input('designation', designation || null)
      .input('qr', qrCode).input('photo', photoPath)
      .query(`
        INSERT INTO duty_pass_registrations
        (transaction_id,name,phone,department_id,designation,qr_code_data,photo_path,status)
        OUTPUT INSERTED.id, INSERTED.transaction_id
        VALUES (@txn,@name,@phone,@dept,@designation,@qr,@photo,'pending')
      `);

    const inserted = result.recordset[0];
    console.log(`[WhatsApp] Send QR to ${phone} - Transaction: ${transactionId}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful. You will receive a WhatsApp message with QR code.',
      id: inserted.id,
      transaction_id: inserted.transaction_id,
      qr_code: qrCode,
    });
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/* ========== LIST (admin/super_admin) ========== */
router.get('/', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const { status, from_date, to_date, department_id } = req.query;

    let query = `
      SELECT dpr.*, d.name as department_name, dp.name as duty_point_name
      FROM duty_pass_registrations dpr
      LEFT JOIN departments d ON dpr.department_id=d.id
      LEFT JOIN duty_points dp ON dpr.duty_point_id=dp.id
      WHERE 1=1
    `;
    const request = pool.request();
    if (status) { query += ' AND dpr.status=@status'; request.input('status', status); }
    if (from_date) { query += ' AND CAST(dpr.created_at AS DATE)>=@from'; request.input('from', from_date); }
    if (to_date) { query += ' AND CAST(dpr.created_at AS DATE)<=@to'; request.input('to', to_date); }
    if (department_id) { query += ' AND dpr.department_id=@dept'; request.input('dept', department_id); }
    query += ' ORDER BY dpr.created_at DESC';

    const result = await request.query(query);
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const registrations = result.recordset.map((r: any) => ({
      ...r,
      photo_url: r.photo_path ? `${baseUrl}/uploads/photo/${r.photo_path}` : null,
    }));

    res.json({ registrations });
  } catch (err) {
    console.error('LIST ERROR:', err);
    res.status(500).json({ error: 'Failed to load registrations' });
  }
});

/* ========== GET SINGLE ========== */
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().input('id', req.params.id).query(`
      SELECT dpr.*, d.name department_name, dp.name duty_point_name
      FROM duty_pass_registrations dpr
      LEFT JOIN departments d ON dpr.department_id=d.id
      LEFT JOIN duty_points dp ON dpr.duty_point_id=dp.id
      WHERE dpr.id=@id
    `);
    if (!result.recordset.length) return res.status(404).json({ error: 'Not found' });

    const data = result.recordset[0];
    res.json({
      registration: data,
      photo_url: data.photo_path ? `${req.protocol}://${req.get('host')}/uploads/photo/${data.photo_path}` : null,
    });
  } catch { res.status(500).json({ error: 'Failed to load' }); }
});

/* ========== ASSIGN DUTY POINT (admin) ========== */
router.put('/:id/assign', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { duty_point_id } = req.body;
  if (!duty_point_id) return res.status(400).json({ error: 'Duty point is required' });

  try {
    const pool = getPool();
    const reg = await pool.request().input('id', req.params.id).query('SELECT * FROM duty_pass_registrations WHERE id=@id');
    if (!reg.recordset.length) return res.status(404).json({ error: 'Registration not found' });

    const point = await pool.request().input('dpid', duty_point_id).query('SELECT * FROM duty_points WHERE id=@dpid AND is_active=1');
    if (!point.recordset.length) return res.status(404).json({ error: 'Duty point not found' });

    const r = reg.recordset[0];
    const p = point.recordset[0];

    const qrData = JSON.stringify({ type: 'duty_pass', txn: r.transaction_id, name: r.name, phone: r.phone, duty_point: p.name });
    const qrCode = await QRCode.toDataURL(qrData);
    await QRCode.toFile(path.join(qrDir, `${r.transaction_id}.png`), qrData);

    await pool.request()
      .input('dpid', duty_point_id).input('qr', qrCode).input('by', req.user?.id).input('id', req.params.id)
      .query("UPDATE duty_pass_registrations SET duty_point_id=@dpid, qr_code_data=@qr, status='approved', approved_by=@by, updated_at=GETDATE() WHERE id=@id");

    res.json({ message: 'Duty point assigned. Pass data sent to user for printing.', transaction_id: r.transaction_id });
  } catch (err) {
    console.error('ASSIGN ERROR:', err);
    res.status(500).json({ error: 'Failed to assign' });
  }
});

/* ========== ISSUE PASS (admin) ========== */
router.put('/:id/issue', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().input('id', req.params.id).query(`
      UPDATE duty_pass_registrations SET status='issued', issued_at=GETDATE()
      OUTPUT INSERTED.phone, INSERTED.transaction_id WHERE id=@id
    `);
    const row = result.recordset[0];
    if (row) console.log(`[WhatsApp] Send to ${row.phone} - Pass Issued ${row.transaction_id}`);
    res.json({ message: 'Pass issued. User can now print.' });
  } catch { res.status(500).json({ error: 'Failed to issue' }); }
});

/* ========== MARK PRINTED ========== */
router.put('/:id/print', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    await pool.request().input('id', req.params.id).query("UPDATE duty_pass_registrations SET status='printed', printed_at=GETDATE() WHERE id=@id");
    res.json({ message: 'Printed' });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

/* ========== PRINT DATA ========== */
router.get('/:id/print-data', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const reg = await pool.request().input('id', req.params.id).query(`
      SELECT dpr.*, d.name department_name, dp.name duty_point_name
      FROM duty_pass_registrations dpr
      LEFT JOIN departments d ON dpr.department_id=d.id
      LEFT JOIN duty_points dp ON dpr.duty_point_id=dp.id
      WHERE dpr.id=@id
    `);
    const settings = await pool.request().query("SELECT * FROM pass_settings WHERE setting_type='duty_pass'");

    const data = reg.recordset[0];
    if (!data) return res.status(404).json({ error: 'Not found' });

    res.json({
      registration: data,
      photo_url: data.photo_path ? `${req.protocol}://${req.get('host')}/uploads/photo/${data.photo_path}` : null,
      settings: settings.recordset[0],
      print_format: { width: '4in', height: '6in', orientation: 'portrait' },
    });
  } catch { res.status(500).json({ error: 'Failed to load' }); }
});

export default router;
