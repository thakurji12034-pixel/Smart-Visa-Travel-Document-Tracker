export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File size exceeds 2 MB limit' : err.message;
    return res.status(400).json({ success: false, message: msg });
  }
  if (err?.message && err.message.includes('Only PDF, JPG, and PNG')) {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate record already exists' });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid record ID format' });
  }

  const status = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';
  return res.status(status).json({ success: false, message });
}
