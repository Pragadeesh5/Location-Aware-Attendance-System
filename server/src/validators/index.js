import { z } from 'zod';
const text = max => z.string().trim().min(1).max(max).refine(value => !/[\u0000-\u001f]/.test(value), 'Control characters are not allowed');
export const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
const latitude = z.number().finite().min(-90).max(90);
const longitude = z.number().finite().min(-180).max(180);
const email = z.string().trim().email().max(254).transform(value => value.toLowerCase());
const password = z.string().min(10).max(72).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Maximum 72 UTF-8 bytes');
export const register = z.object({ name: text(100), email, password, role: z.enum(['student', 'admin']).default('student'), adminInvite: z.string().max(200).optional() }).strict();
export const login = z.object({ email, password: z.string().min(1).max(72) }).strict();
export const venue = z.object({ name: text(100), latitude, longitude, radiusM: z.number().finite().positive().max(5000).default(50) }).strict();
export const venuePatch = venue.partial().refine(value => Object.keys(value).length > 0, 'Provide a field');
export const session = z.object({ title: text(150), venueId: id, startsAt: z.string().datetime({ offset: true }), endsAt: z.string().datetime({ offset: true }) }).strict();
export const sessionPatch = session.partial().refine(value => Object.keys(value).length > 0, 'Provide a field');
export const reading = z.object({ latitude, longitude, accuracyM: z.number().finite().positive() }).strict();
const list = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), q: z.string().trim().max(100).optional(), state: z.enum(['upcoming', 'active', 'closed']).optional(), venueId: id.optional() }).strict();
export const body = schema => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(result.error);
  req.input = result.data;
  next();
};
export function listQuery(req, res, next) {
  const result = list.safeParse(req.query);
  if (!result.success) return next(result.error);
  req.list = result.data;
  next();
}
