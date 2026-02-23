import { Router, Response } from 'express';
import QRCode from 'qrcode';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// Generate tags (batch)
router.post('/generate', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response) => {
  const { from_number, to_number } = req.body;
  const start = from_number || 1;
  const end = to_number || 50000;
  if (end - start > 5000) return res.status(400).json({ error: 'Maximum 5000 tags per batch' });

  try {
    const pool = getPool();
    let count = 0;
    for (let i = start; i <= end; i++) {
      const qrData = JSON.stringify({ type: 'children_tag', tag: i });
      const qrCode = await QRCode.toDataURL(qrData, { width: 150, margin: 1 });
      try {
        await pool.request().input('tag', i).input('qr', qrCode)
          .query('INSERT INTO children_tags (tag_number,qr_code_data) VALUES (@tag,@qr)');
        count++;
      } catch { /* duplicate - skip */ }
    }
    res.status(201).json({ message: `Generated ${count} children tags (${start} to ${end})`, from: start, to: end, generated: count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate tags' });
  }
});

// List tags
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const { status, page = '1', limit = '50', from_tag, to_tag } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    let where = 'WHERE 1=1';
    const countReq = pool.request();
    const dataReq = pool.request();

    if (status) { where += ' AND status=@status'; countReq.input('status', status); dataReq.input('status', status); }
    if (from_tag) { where += ' AND tag_number>=@from'; countReq.input('from', from_tag); dataReq.input('from', from_tag); }
    if (to_tag) { where += ' AND tag_number<=@to'; countReq.input('to', to_tag); dataReq.input('to', to_tag); }

    const totalResult = await countReq.query(`SELECT COUNT(*) as total FROM children_tags ${where}`);
    const total = totalResult.recordset[0].total;

    dataReq.input('limit', limitNum).input('offset', offset);
    const result = await dataReq.query(`SELECT * FROM children_tags ${where} ORDER BY tag_number OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`);

    res.json({ tags: result.recordset, pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load tags' });
  }
});

// Assign tag
router.post('/:tagNumber/assign', authenticate, async (req: AuthRequest, res: Response) => {
  const { tagNumber } = req.params;
  const { child_name, father_name, mobile_number, state } = req.body;
  if (!child_name || !father_name || !mobile_number) return res.status(400).json({ error: 'Child name, father name, and mobile number are required' });

  try {
    const pool = getPool();
    const tag = await pool.request().input('tag', tagNumber).query('SELECT * FROM children_tags WHERE tag_number=@tag');
    if (!tag.recordset.length) return res.status(404).json({ error: 'Tag not found' });
    if (tag.recordset[0].status !== 'unassigned') return res.status(409).json({ error: 'Tag is already assigned' });

    const qrData = JSON.stringify({ type: 'children_tag', tag: parseInt(tagNumber as string), child: child_name, father: father_name, mobile: mobile_number, state: state || '' });
    const qrCode = await QRCode.toDataURL(qrData, { width: 150, margin: 1 });

    await pool.request()
      .input('child', child_name).input('father', father_name).input('mobile', mobile_number)
      .input('state', state || null).input('qr', qrCode).input('tag', tagNumber)
      .query("UPDATE children_tags SET child_name=@child, father_name=@father, mobile_number=@mobile, state=@state, qr_code_data=@qr, status='assigned', assigned_at=GETDATE() WHERE tag_number=@tag");

    res.json({ message: 'Tag assigned successfully', tag_number: parseInt(tagNumber as string), child_name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Assignment failed' });
  }
});

// Verify tag
router.post('/:tagNumber/verify', authenticate, async (req: AuthRequest, res: Response) => {
  const { tagNumber } = req.params;
  try {
    const pool = getPool();
    const tag = await pool.request().input('tag', tagNumber).query('SELECT * FROM children_tags WHERE tag_number=@tag');
    if (!tag.recordset.length) return res.status(404).json({ error: 'Tag not found' });
    if (tag.recordset[0].status === 'unassigned') return res.status(400).json({ error: 'Tag has not been assigned yet' });

    await pool.request().input('by', req.user?.id).input('tag', tagNumber)
      .query("UPDATE children_tags SET status='verified', verified_at=GETDATE(), verified_by=@by WHERE tag_number=@tag");

    const t = tag.recordset[0];
    res.json({ message: 'Tag verified', tag: { tag_number: t.tag_number, child_name: t.child_name, father_name: t.father_name, mobile_number: t.mobile_number, state: t.state } });
  } catch { res.status(500).json({ error: 'Verification failed' }); }
});

// Scan QR
router.get('/:tagNumber/scan', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().input('tag', req.params.tagNumber).query('SELECT * FROM children_tags WHERE tag_number=@tag');
    if (!result.recordset.length) return res.status(404).json({ error: 'Tag not found' });
    res.json({ tag: result.recordset[0] });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// Print batch
router.get('/print-batch', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const { from_tag = '1', to_tag = '100' } = req.query;
    const tags = await pool.request().input('from', from_tag).input('to', to_tag)
      .query('SELECT * FROM children_tags WHERE tag_number>=@from AND tag_number<=@to ORDER BY tag_number');
    const settings = await pool.request().query("SELECT * FROM pass_settings WHERE setting_type='children_tag'");
    res.json({ tags: tags.recordset, settings: settings.recordset[0] });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

export default router;
