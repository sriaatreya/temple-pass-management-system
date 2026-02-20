import { Router, Response } from 'express';
import QRCode from 'qrcode';
import db from '../db/database';
import { AuthRequest, authenticate, requireAdminOrAbove } from '../middleware/auth';

const router = Router();

// Generate children tags (admin/super_admin) - batch generate
router.post('/generate', authenticate, requireAdminOrAbove, async (req: AuthRequest, res: Response): Promise<void> => {
  const { from_number, to_number } = req.body;
  const start = from_number || 1;
  const end = to_number || 50000;

  if (end - start > 5000) {
    res.status(400).json({ error: 'Maximum 5000 tags per batch. Please generate in smaller batches.' });
    return;
  }

  const insertStmt = db.prepare(
    'INSERT OR IGNORE INTO children_tags (tag_number, qr_code_data) VALUES (?, ?)'
  );

  const generateBatch = db.transaction(async () => {
    let count = 0;
    for (let i = start; i <= end; i++) {
      const qrData = JSON.stringify({ type: 'children_tag', tag: i });
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 150, margin: 1 });
      const result = insertStmt.run(i, qrCodeDataUrl);
      if (result.changes > 0) count++;
    }
    return count;
  });

  try {
    const count = await generateBatch();
    res.status(201).json({
      message: `Generated ${count} children tags (${start} to ${end})`,
      from: start,
      to: end,
      generated: count,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate tags' });
  }
});

// List children tags with pagination
router.get('/', authenticate, (req: AuthRequest, res: Response): void => {
  const { status, page = '1', limit = '50', from_tag, to_tag } = req.query;
  const pageNum = parseInt(page as string, 10);
  const limitNum = parseInt(limit as string, 10);
  const offset = (pageNum - 1) * limitNum;

  let query = 'SELECT * FROM children_tags WHERE 1=1';
  let countQuery = 'SELECT COUNT(*) as total FROM children_tags WHERE 1=1';
  const params: any[] = [];
  const countParams: any[] = [];

  if (status) {
    query += ' AND status = ?';
    countQuery += ' AND status = ?';
    params.push(status);
    countParams.push(status);
  }
  if (from_tag) {
    query += ' AND tag_number >= ?';
    countQuery += ' AND tag_number >= ?';
    params.push(from_tag);
    countParams.push(from_tag);
  }
  if (to_tag) {
    query += ' AND tag_number <= ?';
    countQuery += ' AND tag_number <= ?';
    params.push(to_tag);
    countParams.push(to_tag);
  }

  const total = (db.prepare(countQuery).get(...countParams) as any).total;

  query += ' ORDER BY tag_number ASC LIMIT ? OFFSET ?';
  params.push(limitNum, offset);

  const tags = db.prepare(query).all(...params);

  res.json({
    tags,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// Assign tag (scan QR at entry point)
router.post('/:tagNumber/assign', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { tagNumber } = req.params;
  const { child_name, father_name, mobile_number, state } = req.body;

  if (!child_name || !father_name || !mobile_number) {
    res.status(400).json({ error: 'Child name, father name, and mobile number are required' });
    return;
  }

  const tag = db.prepare('SELECT * FROM children_tags WHERE tag_number = ?').get(tagNumber) as any;
  if (!tag) {
    res.status(404).json({ error: 'Tag not found' });
    return;
  }

  if (tag.status !== 'unassigned') {
    res.status(409).json({ error: 'Tag is already assigned' });
    return;
  }

  // Update QR with child data
  const qrData = JSON.stringify({
    type: 'children_tag',
    tag: parseInt(tagNumber as string),
    child: child_name,
    father: father_name,
    mobile: mobile_number,
    state: state || '',
  });
  const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 150, margin: 1 });

  db.prepare(`
    UPDATE children_tags 
    SET child_name = ?, father_name = ?, mobile_number = ?, state = ?, 
        qr_code_data = ?, status = 'assigned', assigned_at = CURRENT_TIMESTAMP
    WHERE tag_number = ?
  `).run(child_name, father_name, mobile_number, state || null, qrCodeDataUrl, tagNumber);

  res.json({
    message: 'Tag assigned successfully',
    tag_number: parseInt(tagNumber as string),
    child_name,
  });
});

// Verify tag (scan QR at verification counter)
router.post('/:tagNumber/verify', authenticate, (req: AuthRequest, res: Response): void => {
  const { tagNumber } = req.params;

  const tag = db.prepare('SELECT * FROM children_tags WHERE tag_number = ?').get(tagNumber) as any;
  if (!tag) {
    res.status(404).json({ error: 'Tag not found' });
    return;
  }

  if (tag.status === 'unassigned') {
    res.status(400).json({ error: 'Tag has not been assigned yet' });
    return;
  }

  db.prepare(`
    UPDATE children_tags 
    SET status = 'verified', verified_at = CURRENT_TIMESTAMP, verified_by = ?
    WHERE tag_number = ?
  `).run(req.user?.id, tagNumber);

  res.json({
    message: 'Tag verified successfully',
    tag: {
      tag_number: tag.tag_number,
      child_name: tag.child_name,
      father_name: tag.father_name,
      mobile_number: tag.mobile_number,
      state: tag.state,
    },
  });
});

// Scan QR - returns tag data for display
router.get('/:tagNumber/scan', authenticate, (req: AuthRequest, res: Response): void => {
  const { tagNumber } = req.params;

  const tag = db.prepare('SELECT * FROM children_tags WHERE tag_number = ?').get(tagNumber) as any;
  if (!tag) {
    res.status(404).json({ error: 'Tag not found' });
    return;
  }

  res.json({ tag });
});

// Get print data for tag range
router.get('/print-batch', authenticate, (req: AuthRequest, res: Response): void => {
  const { from_tag = '1', to_tag = '100' } = req.query;

  const tags = db.prepare(
    'SELECT * FROM children_tags WHERE tag_number >= ? AND tag_number <= ? ORDER BY tag_number'
  ).all(from_tag, to_tag);

  const settings = db.prepare('SELECT * FROM pass_settings WHERE setting_type = ?').get('children_tag');

  res.json({ tags, settings });
});

export default router;
