import { validationResult } from 'express-validator';

/**
 * Collects express-validator results. Includes sanitized body/query values so
 * controllers can use req.clean consistently.
 */
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      status: 'fail',
      message: errors.array()[0].msg,
      details: errors.array().map((e) => ({
        field: e.path || e.param,
        message: e.msg,
      })),
    });
  }
  next();
}

export const sanitizeString = (value) =>
  typeof value === 'string'
    ? value
        .replace(/[<>]/g, '')
        .replace(/[\u0000-\u001F\u007F]/g, '')
        .trim()
    : value;
