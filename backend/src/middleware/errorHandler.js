const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Image file size must be under 5MB' });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err.message && err.message.includes('Only JPEG, PNG, WEBP')) {
    return res.status(400).json({ message: err.message });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ message: 'A record with that unique value already exists' });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ message: 'Requested record was not found' });
  }

  console.error('Unhandled error:', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
