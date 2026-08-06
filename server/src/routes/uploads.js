const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '';
    cb(null, `${Date.now()}-${uuidv4()}${ext}`);
  },
});

const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/heif',
  'image/webp',
  'application/pdf',
]);

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      ALLOWED.has(file.mimetype) ||
      /\.(jpe?g|png|heic|heif|webp|pdf)$/i.test(file.originalname);
    if (!ok) return cb(new Error('Only images (JPEG/PNG/HEIC/WebP) and PDF are allowed'));
    return cb(null, true);
  },
});

router.post(
  '/',
  authRequired,
  attachUser,
  upload.array('files', 10),
  (req, res) => {
    const files = (req.files || []).map((f) => ({
      originalName: f.originalname,
      filename: f.filename,
      mimeType: f.mimetype,
      size: f.size,
      path: `/uploads/${f.filename}`,
      optimized: String(req.body.optimized || '') === 'true',
    }));
    res.status(201).json({ files });
  }
);

module.exports = router;
