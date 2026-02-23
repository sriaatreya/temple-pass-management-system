import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getPool } from '../db/db';
import { AuthRequest, authenticate, requireSuperAdmin } from '../middleware/auth';

const router = Router();

const uploadsDir = path.join('uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname)),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().query('SELECT * FROM pass_settings');
    res.json({ settings: result.recordset });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.get('/:type', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const pool = getPool();
    const result = await pool.request().input('type', req.params.type).query('SELECT * FROM pass_settings WHERE setting_type=@type');
    if (!result.recordset.length) return res.status(404).json({ error: 'Not found' });
    res.json({ settings: result.recordset[0] });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

router.put('/:type', authenticate, requireSuperAdmin, async (req: AuthRequest, res: Response) => {
  const { header_bg_color, footer_bg_color, header_text_color, footer_text_color, card_bg_color, card_text_color } = req.body;

  try {
    const pool = getPool();
    const updates: string[] = [];
    const request = pool.request().input('type', req.params.type).input('by', req.user?.id);

    if (header_bg_color !== undefined) { updates.push('header_bg_color=@hbg'); request.input('hbg', header_bg_color); }
    if (footer_bg_color !== undefined) { updates.push('footer_bg_color=@fbg'); request.input('fbg', footer_bg_color); }
    if (header_text_color !== undefined) { updates.push('header_text_color=@htc'); request.input('htc', header_text_color); }
    if (footer_text_color !== undefined) { updates.push('footer_text_color=@ftc'); request.input('ftc', footer_text_color); }
    if (card_bg_color !== undefined) { updates.push('card_bg_color=@cbg'); request.input('cbg', card_bg_color); }
    if (card_text_color !== undefined) { updates.push('card_text_color=@ctc'); request.input('ctc', card_text_color); }
    updates.push('updated_by=@by', 'updated_at=GETDATE()');

    await request.query(`UPDATE pass_settings SET ${updates.join(',')} WHERE setting_type=@type`);
    res.json({ message: 'Settings updated' });
  } catch { res.status(500).json({ error: 'Failed' }); }
});

// Upload images (super admin only)
const uploadImage = (field: string) => [
  authenticate, requireSuperAdmin, upload.single('image'),
  async (req: AuthRequest, res: Response) => {
    if (!req.file) return res.status(400).json({ error: 'Image file is required' });
    const imagePath = `/uploads/${req.file.filename}`;
    try {
      const pool = getPool();
      await pool.request().input('path', imagePath).input('by', req.user?.id).input('type', req.params.type)
        .query(`UPDATE pass_settings SET ${field}=@path, updated_by=@by, updated_at=GETDATE() WHERE setting_type=@type`);
      res.json({ message: 'Image uploaded', path: imagePath });
    } catch { res.status(500).json({ error: 'Failed' }); }
  },
];

router.post('/:type/header-image', ...uploadImage('header_image_path'));
router.post('/:type/footer-image', ...uploadImage('footer_image_path'));
router.post('/:type/signature-image', ...uploadImage('signature_image_path'));

export default router;
