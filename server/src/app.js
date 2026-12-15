import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import routes from './routes/index.js';
import { verifyOrigin } from './middleware/auth.js';
import { errorHandler } from './middleware/errors.js';
import { limiter } from './middleware/rateLimit.js';
import { ApiError } from './utils/errors.js';
export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY_HOPS);
app.use(pinoHttp({
  logger, genReqId: () => randomUUID(),
  serializers: { req: req => ({ id: req.id, method: req.method }), res: res => ({ statusCode: res.statusCode }) }
}));
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type'], exposedHeaders: ['Retry-After'] }));
app.use(verifyOrigin);
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use('/api/v1', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/v1', limiter('global', 600, 60000));
app.use('/api/v1', routes);
app.use((req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'Endpoint was not found.')));
app.use(errorHandler);
