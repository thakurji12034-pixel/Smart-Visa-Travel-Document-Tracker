import multer from 'multer';

const ALLOWED = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      return cb(new Error('Only PDF, JPG, and PNG supporting files up to 2 MB are allowed'));
    }
    cb(null, true);
  },
});
