import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, timingSafeEqual } from 'node:crypto';
import { env, cookieOptions } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/errors.js';
export const publicUser = user => ({ id: String(user._id), name: user.name, email: user.email, role: user.role });
const hash = value => createHash('sha256').update(value).digest();
const dummyHash = await bcrypt.hash('dummy-unused-password', 12);
export async function register(input) {
  if (input.role === 'admin' && !timingSafeEqual(hash(input.adminInvite ?? ''), hash(env.ADMIN_INVITE))) {
    throw new ApiError(403, 'INVALID_INVITE', 'The admin invitation is invalid.');
  }
  return User.create({ name: input.name, email: input.email, role: input.role, passwordHash: await bcrypt.hash(input.password, 12) });
}
export async function login(input) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);
  if (!user || !valid) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  return user;
}
export function setAuthCookie(res, user) {
  const token = jwt.sign({}, env.JWT_SECRET, { algorithm: 'HS256', subject: String(user._id), issuer: 'attendance', audience: 'attendance-web', expiresIn: '30m' });
  res.cookie('access_token', token, { ...cookieOptions, maxAge: 1800000 });
}
