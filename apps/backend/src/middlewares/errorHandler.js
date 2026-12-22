import { ZodError } from 'zod';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';
import logger from '../shared/logger.js';

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err instanceof ZodError) {
    statusCode = 422;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof multer.MulterError) {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds maximum allowed size (5MB)'
        : err.message;
  } else if (err?.code === 'P2002') {
    statusCode = 409;
    message = 'Resource conflict: duplicate record violates unique constraint';
  } else if (err?.code === 'P2025') {
    statusCode = 404;
    message = 'Requested record not found';
  } else if (!(err instanceof ApiError)) {
    logger.error('Unhandled server error', {
      name: err?.name,
      message: err?.message,
      path: req.originalUrl,
    });
    if (process.env.NODE_ENV === 'production') {
      message = 'Internal server error';
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    errors,
  });
}
