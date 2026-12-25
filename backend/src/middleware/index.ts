import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { HttpError, wrap } from '../utils/http.js';

declare global {
  namespace Express {
    interface Request { user?: { id: string; role: string; name: string; email: string } }
  }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) =>
  wrap(async () => {
    const token = req.cookies?.token;
    if (!token) throw new HttpError(401, 'Please sign in to continue');
    let payload: { sub: string; v: number };
    try { payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as unknown as typeof payload; }
    catch { throw new HttpError(401, 'Your session has expired'); }
    // Role is always read from the database, never from the client or token.
    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.v) throw new HttpError(401, 'Your session has expired');
    req.user = { id: user.id, role: user.role, name: user.name, email: user.email };
    next();
  })(req, res, next);

export const requireAdmin = [requireAuth, (req: Request, _res: Response, next: NextFunction) =>
  next(req.user?.role === 'admin' ? undefined : new HttpError(403, 'Admin access required'))];

/** CSRF defence: state-changing browser requests must come from our own origin. */
export const sameOrigin = (req: Request, _res: Response, next: NextFunction) => {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && origin !== env.clientUrl) return next(new HttpError(403, 'Origin not allowed'));
  next();
};

export const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again later.' } });
export const apiLimiter = rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: true, legacyHeaders: false });

export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) return res.status(400).json({ message: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err?.code === 11000) return res.status(409).json({ message: 'That record already exists' });
  if (err?.name === 'CastError' || err?.name === 'ValidationError') return res.status(400).json({ message: 'Invalid input' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
};
