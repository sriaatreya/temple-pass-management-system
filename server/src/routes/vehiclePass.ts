import { Router, Response } from 'express';
import QRCode from 'qrcode';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

function generateVehicleTransactionId(): string {
  const d = new Date();
  return `VP${d.toISOString().slice(0, 10).replace(/-/g, '')}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
}

router.post('/register', authenticate, async (req: AuthRequest, res: Response) => {
  const { vehicle_number, owner_name, phone, department_id, vehicle_type, purpose } = req.body;
  if (!vehicle_number || !owner_name || !phone || !department_id)
    return res.status(400).json({ error: 'Vehicle number, owner name, phone, and department are required' });

  try {
    const pool = getPool();
    const txn = generateVehicleTransactionId();
    const qrData = JSON.stringify({ type: 'vehicle_pass', txn, vehicle: vehicle_number, owner: owner_name });
    const qrCode = await QRCode.toDataURL(qrData);

    const result = await pool.request()
      .input('txn', txn).input('vn', vehicle_number).input('owner', owner_name)
      .input('phone', phone).input('dept', department_id).input('vt', vehicle_type || null)
      .input('purpose', purpose || null).input('qr', qrCode).input('by', req.user?.id)
      .query(`
        INSERT INTO vehicle_pass_registrations
        (transaction_id,vehicle_number,owner_name,phone,department_id,vehicle_type,purpose,qr_code_data,status,registered_by)
        OUTPUT INSERTED.id
        VALUES (@txn,@vn,@owner,@phone,@dept,@vt,@purpose,@qr,'pending',@by)
      `);

    res.status(201).json({ message: 'Vehicle pass registration submitted', transaction_id: txn, id: result.recordset[0].id, qr_code: qrCode });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.get('/', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const { status, from_date, to_date } = req.query;
    let query = `SELECT vpr.*, d.name as department_name FROM vehicle_pass_registrations vpr LEFT JOIN departments d ON vpr.department_id=d.id WHERE 1=1`;
    const request = pool.request();
    if (status) { query += ' AND vpr.status=@status'; request.input('status', status); }
    if (from_date) { query += ' AND CAST(vpr.created_at AS DATE)>=@from'; request.input('from', from_date); }
    if (to_date) { query += ' AND CAST(vpr.created_at AS DATE)<=@to'; request.input('to', to_date); }
    query += ' ORDER BY vpr.created_at DESC';
    const result = await request.query(query);
    res.json({ registrations: result.recordset });
  } catch { res.status(500).json({ error: 'Failed to load' }); }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().input('id', req.params.id).query(`
      SELECT vpr.*, d.name as department_name FROM vehicle_pass_registrations vpr
      LEFT JOIN departments d ON vpr.department_id=d.id WHERE vpr.id=@id
    `);
    if (!result.recordset.length) return res.status(404).json({ error: 'Not found' });
    res.json({ registration: result.recordset[0] });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.put('/:id/approve', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    await pool.request().input('by', req.user?.id).input('id', req.params.id)
      .query("UPDATE vehicle_pass_registrations SET status='approved', approved_by=@by, updated_at=GETDATE() WHERE id=@id");
    res.json({ message: 'Vehicle pass approved' });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.put('/:id/print', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    await pool.request().input('id', req.params.id)
      .query("UPDATE vehicle_pass_registrations SET status='printed', printed_at=GETDATE() WHERE id=@id");
    res.json({ message: 'Printed' });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.get('/:id/print-data', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const reg = await pool.request().input('id', req.params.id).query(`
      SELECT vpr.*, d.name department_name FROM vehicle_pass_registrations vpr
      LEFT JOIN departments d ON vpr.department_id=d.id WHERE vpr.id=@id
    `);
    const settings = await pool.request().query("SELECT * FROM pass_settings WHERE setting_type='vehicle_pass'");
    if (!reg.recordset.length) return res.status(404).json({ error: 'Not found' });
    res.json({ registration: reg.recordset[0], settings: settings.recordset[0], print_format: { size: 'A4', orientation: 'portrait' } });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
