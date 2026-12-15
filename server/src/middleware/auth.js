import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError, asyncRoute } from '../utils/errors.js';
export const authenticate = asyncRoute(async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify(req.cookies.access_token, env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'attendance', audience: 'attendance-web' });
  } catch {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in again.');
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) throw new ApiError(401, 'UNAUTHENTICATED', 'Please sign in again.');
  next();
});
export const role = required => (req, res, next) => {
  if (req.user.role !== required) return next(new ApiError(403, 'FORBIDDEN', 'You cannot perform this action.'));
  next();
};
export function verifyOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('Origin') !== env.FRONTEND_ORIGIN) return next(new ApiError(403, 'INVALID_ORIGIN', 'Request origin is not allowed.'));
  next();
}
