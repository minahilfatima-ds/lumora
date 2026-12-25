import { isValidObjectId } from 'mongoose';
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };

export const must = <T>(value: T, what = 'Resource'): NonNullable<T> => {
  if (!value) throw new HttpError(404, `${what} not found`);
  return value;
};

export const oid = (value: unknown, what = 'Resource'): string => {
  if (typeof value !== 'string' || !isValidObjectId(value)) throw new HttpError(404, `${what} not found`);
  return value;
};

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
