import env from '../config/env.js';
import { SECURITY } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const requestedWith = req.get(SECURITY.CSRF_HEADER_NAME);
  if (requestedWith !== SECURITY.CSRF_HEADER_VALUE) {
    return next(new ApiError(403, 'CSRF validation failed: missing or invalid X-Requested-With header'));
  }

  const origin = req.get('origin');
  if (origin) {
    const normalized = origin.trim().replace(/\/+$/, '');
    if (!env.ALLOWED_ORIGINS.has(normalized)) {
      return next(new ApiError(403, 'CSRF validation failed: Origin not allowed'));
    }
  }

  return next();
}

export default csrfProtection;
