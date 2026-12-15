import mongoose from 'mongoose';
import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { initializeIndexes } from './models/index.js';
await connectDatabase();
await initializeIndexes();
const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, 'Attendance API started'));
function shutdown() {
  server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
