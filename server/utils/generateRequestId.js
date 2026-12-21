import crypto from 'node:crypto';

/**
 * Human-friendly, collision-resistant tracking id, e.g. BB-2026-8F3A2C.
 * The full id is returned to the requester; public tracking shows limited data.
 */
export function generateRequestId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BB-${year}-${suffix}`;
}
