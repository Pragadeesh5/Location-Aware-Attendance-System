import { createHmac } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { RateCounter } from '../models/index.js';
import { env } from '../config/env.js';
class MongoRateStore {
  constructor(prefix) { this.prefix = prefix; }
  init(options) { this.windowMs = options.windowMs; }
  identifier(key) {
    const bucket = Math.floor(Date.now() / this.windowMs);
    const hash = createHmac('sha256', env.RATE_LIMIT_SECRET).update(key).digest('hex');
    return `${this.prefix}:${bucket}:${hash}`;
  }
  async increment(key) {
    const resetTime = new Date((Math.floor(Date.now() / this.windowMs) + 1) * this.windowMs);
    const _id = this.identifier(key);
    let record;
    try {
      record = await RateCounter.findOneAndUpdate({ _id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: resetTime } }, { upsert: true, new: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      record = await RateCounter.findOneAndUpdate({ _id }, { $inc: { count: 1 } }, { new: true });
    }
    return { totalHits: record.count, resetTime };
  }
  async decrement(key) { await RateCounter.updateOne({ _id: this.identifier(key), count: { $gt: 0 } }, { $inc: { count: -1 } }); }
  async resetKey(key) { await RateCounter.deleteOne({ _id: this.identifier(key) }); }
}
export function limiter(prefix, limit, windowMs, perUser = false) {
  return rateLimit({
    limit, windowMs, store: new MongoRateStore(prefix), standardHeaders: 'draft-7', legacyHeaders: false,
    ...(perUser ? { keyGenerator: req => String(req.user._id) } : {}),
    handler: (req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please retry later.' } })
  });
}
