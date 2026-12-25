import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { api } from './routes/index.js';
import { apiLimiter, errorHandler, sameOrigin } from './middleware/index.js';
import { HttpError } from './utils/http.js';

export const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.get('/api/health', (_req, res) => { res.json({ ok: true }); });
app.use('/api', apiLimiter, sameOrigin, api);
app.use((_req, _res, next) => next(new HttpError(404, 'Not found')));
app.use(errorHandler);
