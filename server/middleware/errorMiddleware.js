import { AppError } from '../utils/AppError.js';

function sendError(err, req, res) {
  const statusCode = err.statusCode || 500;
  const status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    status,
    message: err.message || 'Something went wrong. Please try again.',
    ...(err.details ? { details: err.details } : {}),
    ...(process.env.NODE_ENV === 'development' && statusCode === 500
      ? { stack: err.stack }
      : {}),
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    status: 'fail',
    message: `Route ${req.originalUrl} does not exist on this server.`,
  });
}

export function errorHandler(err, req, res, next) {
  let error = err;

  if (err.name === 'CastError') {
    error = new AppError(`Invalid value for ${err.path}`, 400);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    error = new AppError(
      `${field.charAt(0).toUpperCase() + field.slice(1)} is already registered.`,
      409,
    );
  } else if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = new AppError('Please check the highlighted fields.', 400, details);
  } else if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid authentication token.', 401);
  }

  sendError(error, req, res);
}
