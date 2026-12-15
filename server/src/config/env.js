import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1), FRONTEND_ORIGIN: z.string().url(),
  JWT_SECRET: z.string().min(32), ADMIN_INVITE: z.string().min(24),
  RATE_LIMIT_SECRET: z.string().min(32),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  SMTP_HOST: z.string().default(''), SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_SECURE: z.enum(['true', 'false']).default('true'),
  SMTP_REQUIRE_TLS: z.enum(['true', 'false']).default('true'),
  SMTP_USER: z.string().default(''), SMTP_PASS: z.string().default(''), SMTP_FROM: z.string().default(''),
  REMINDER_BATCH_SIZE: z.coerce.number().int().min(1).max(20).default(5)
});
const parsed = schema.safeParse(process.env);
if (!parsed.success) throw new Error(`Invalid environment fields: ${Object.keys(parsed.error.flatten().fieldErrors).join(', ')}`);
export const env = parsed.data;
export const production = env.NODE_ENV === 'production';
if (production && (!env.FRONTEND_ORIGIN.startsWith('https://') ||
  [env.JWT_SECRET, env.ADMIN_INVITE, env.RATE_LIMIT_SECRET].some(value => value.startsWith('replace-')))) {
  throw new Error('Production requires HTTPS and generated secrets');
}
export const cookieOptions = { httpOnly: true, secure: production, sameSite: 'strict', path: '/' };
