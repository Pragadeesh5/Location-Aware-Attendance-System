import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { setTimeout as sleep } from 'node:timers/promises';
import { env, production } from '../config/env.js';
import { logger } from '../config/logger.js';
import { connectDatabase } from '../config/database.js';
import { initializeIndexes } from '../models/index.js';
import { processBatch } from './reminderProcessor.js';
if (!env.SMTP_HOST || !env.SMTP_FROM) throw new Error('Set SMTP_HOST and SMTP_FROM');
if (production && env.SMTP_SECURE !== 'true' && env.SMTP_REQUIRE_TLS !== 'true') throw new Error('Production SMTP requires TLS');
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE === 'true', requireTLS: env.SMTP_REQUIRE_TLS === 'true',
  ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
  connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 30000
});
await connectDatabase();
await initializeIndexes();
await transporter.verify();
let running = true;
process.once('SIGTERM', () => { running = false; });
process.once('SIGINT', () => { running = false; });
logger.info('Reminder worker started');
while (running) {
  try { await processBatch(transporter); }
  catch (error) { logger.error({ err: error }, 'Reminder batch failed'); }
  await sleep(2000);
}
transporter.close();
await mongoose.disconnect();
