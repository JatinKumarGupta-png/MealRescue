const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'set-cookie',
  'jwt',
  'secret',
]);

export function redactObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redactObject);

  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase()) || SENSITIVE_KEYS.has(key)) {
      cleaned[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      cleaned[key] = redactObject(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export const logger = {
  info(message, meta = null) {
    if (process.env.NODE_ENV === 'test') return;
    if (meta) {
      console.log(`[INFO] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  warn(message, meta = null) {
    if (process.env.NODE_ENV === 'test') return;
    if (meta) {
      console.warn(`[WARN] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  error(message, meta = null) {
    if (process.env.NODE_ENV === 'test') return;
    if (meta) {
      console.error(`[ERROR] ${message}`, JSON.stringify(redactObject(meta)));
    } else {
      console.error(`[ERROR] ${message}`);
    }
  },
};

export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('HTTP Request', {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
}

export default logger;
