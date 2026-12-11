import { ApiError } from '../utils/ApiError.js';
import { isProd } from '../config/env.js';

export const notFoundHandler = (req, _res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));

export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  let details = err.details;
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `${field} already exists`;
    details = { [field]: `This ${field} is already registered` };
  } else if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  else if (err.name === 'ValidationError') { status = 400; message = 'Validation failed'; }
  else if (err.name === 'MulterError') { status = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (photos up to 3MB, bills up to 5MB)' : err.message; }
  if (status >= 500) { console.error(err); if (isProd) message = 'Internal server error'; }
  res.status(status).json({ success: false, message, details });
};
