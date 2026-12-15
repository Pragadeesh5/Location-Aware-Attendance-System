import { ZodError } from 'zod';
import { ApiError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the supplied fields.', details: error.flatten() } });
  if (error.code === 11000) return res.status(409).json({ error: { code: 'DUPLICATE', message: 'This record already exists.' } });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  if (error instanceof ApiError) return res.status(error.status).json({ error: { code: error.code, message: error.message, details: error.details } });
  logger.error({ err: error, requestId: req.id }, 'Request failed');
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please retry.' } });
}
