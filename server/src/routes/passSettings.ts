import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from '../db/database';
import { AuthRequest, authenticate, requireSuperAdmin } from '../middleware/auth';

const router = Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Get all pass settings
router.get('/', authenticate, (req: AuthRequest, res: Response): void => {
  const settings = db.prepare('SELECT * FROM pass_settings').all();
  res.json({ settings });
});

// Get settings for a specific pass type
router.get('/:type', authenticate, (req: AuthRequest, res: Response): void => {
  const { type } = req.params;
  const settings = db.prepare('SELECT * FROM pass_settings WHERE setting_type = ?').get(type);
  if (!settings) {
    res.status(404).json({ error: 'Settings not found' });
    return;
  }
  res.json({ settings });
});

// Update pass settings (super admin only)
router.put('/:type', authenticate, requireSuperAdmin, (req: AuthRequest, res: Response): void => {
  const { type } = req.params;
  const {
    header_bg_color,
    footer_bg_color,
    header_text_color,
    footer_text_color,
    card_bg_color,
    card_text_color,
  } = req.body;

  const settings = db.prepare('SELECT id FROM pass_settings WHERE setting_type = ?').get(type);
  if (!settings) {
    res.status(404).json({ error: 'Settings not found' });
    return;
  }

  const updates: string[] = [];
  const values: any[] = [];

  if (header_bg_color !== undefined) { updates.push('header_bg_color = ?'); values.push(header_bg_color); }
  if (footer_bg_color !== undefined) { updates.push('footer_bg_color = ?'); values.push(footer_bg_color); }
  if (header_text_color !== undefined) { updates.push('header_text_color = ?'); values.push(header_text_color); }
  if (footer_text_color !== undefined) { updates.push('footer_text_color = ?'); values.push(footer_text_color); }
  if (card_bg_color !== undefined) { updates.push('card_bg_color = ?'); values.push(card_bg_color); }
  if (card_text_color !== undefined) { updates.push('card_text_color = ?'); values.push(card_text_color); }

  updates.push('updated_by = ?');
  values.push(req.user?.id);
  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(type);

  db.prepare(`UPDATE pass_settings SET ${updates.join(', ')} WHERE setting_type = ?`).run(...values);
  res.json({ message: 'Settings updated' });
});

// Upload header image (super admin only)
router.post('/:type/header-image', authenticate, requireSuperAdmin, upload.single('image'), (req: AuthRequest, res: Response): void => {
  const { type } = req.params;
  if (!req.file) {
    res.status(400).json({ error: 'Image file is required' });
    return;
  }

  const imagePath = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE pass_settings SET header_image_path = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_type = ?')
    .run(imagePath, req.user?.id, type);

  res.json({ message: 'Header image uploaded', path: imagePath });
});

// Upload footer image (super admin only)
router.post('/:type/footer-image', authenticate, requireSuperAdmin, upload.single('image'), (req: AuthRequest, res: Response): void => {
  const { type } = req.params;
  if (!req.file) {
    res.status(400).json({ error: 'Image file is required' });
    return;
  }

  const imagePath = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE pass_settings SET footer_image_path = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_type = ?')
    .run(imagePath, req.user?.id, type);

  res.json({ message: 'Footer image uploaded', path: imagePath });
});

// Upload signature image (super admin only)
router.post('/:type/signature-image', authenticate, requireSuperAdmin, upload.single('image'), (req: AuthRequest, res: Response): void => {
  const { type } = req.params;
  if (!req.file) {
    res.status(400).json({ error: 'Image file is required' });
    return;
  }

  const imagePath = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE pass_settings SET signature_image_path = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_type = ?')
    .run(imagePath, req.user?.id, type);

  res.json({ message: 'Signature image uploaded', path: imagePath });
});

export default router;
