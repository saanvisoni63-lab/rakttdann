export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const badRequest = (message, details) => new AppError(message, 400, details);
export const unauthorized = (message = 'You are not logged in. Please log in first.') =>
  new AppError(message, 401);
export const forbidden = (message = 'You do not have permission to perform this action.') =>
  new AppError(message, 403);
export const notFound = (message = 'Resource not found.') => new AppError(message, 404);
export const conflict = (message = 'A resource with these details already exists.') =>
  new AppError(message, 409);
