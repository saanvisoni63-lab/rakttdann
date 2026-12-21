import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError, unauthorized, forbidden } from '../utils/AppError.js';
import { catchAsync } from '../utils/catchAsync.js';

export const protect = catchAsync(async (req, res, next) => {
  let token;
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) token = header.split(' ')[1];

  if (!token) return next(unauthorized());

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    return next(unauthorized('Invalid authentication token.'));
  }

  const user = await User.findById(decoded.id).select('+password');
  if (!user) return next(unauthorized('The account for this token no longer exists.'));
  if (!user.isActive) return next(forbidden('This account has been deactivated.'));

  req.user = user;
  req.token = token;
  next();
});

/** Role guard: authorize('admin') or authorize('donor', 'requester'). */
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) {
    return next(forbidden('Your role does not allow access to this resource.'));
  }
  next();
};

/** Prevent logged-in users from reaching login/register pages' API actions. */
export const optionalAuth = catchAsync(async (req, res, next) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch {
      // Optional auth simply continues anonymously on invalid tokens.
    }
  }
  next();
});
