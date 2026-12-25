import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import * as v from '../validators/index.js';
import { HttpError, wrap, must } from '../utils/http.js';

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const publicUser = (u: any) => ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone });
const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: env.production, path: '/' };
const dummyHash = bcrypt.hashSync('timing-equaliser', 12);

function signIn(res: Response, user: any, remember = false) {
  const days = remember ? 30 : 1;
  const token = jwt.sign({ sub: user.id, v: user.tokenVersion }, env.jwtSecret, { expiresIn: `${days}d` });
  res.cookie('token', token, { ...cookie, ...(remember && { maxAge: days * 864e5 }) });
}

export const register = wrap(async (req, res) => {
  const data = v.register.parse(req.body); // unknown keys such as "role" are dropped
  if (await User.exists({ email: data.email })) throw new HttpError(409, 'An account with this email already exists');
  const user = await User.create({ name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 12) });
  signIn(res, user);
  res.status(201).json({ user: publicUser(user) });
});

export const login = wrap(async (req, res) => {
  const { email, password, remember } = v.login.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password');
  signIn(res, user, remember);
  res.json({ user: publicUser(user) });
});

export const logout = wrap(async (req, res) => {
  res.clearCookie('token', cookie).json({ ok: true });
});

export const me = wrap(async (req, res) => {
  res.json({ user: publicUser(must(await User.findById(req.user!.id), 'User')) });
});

export const forgotPassword = wrap(async (req, res) => {
  const { email } = v.forgot.parse(req.body);
  const token = crypto.randomBytes(32).toString('hex');
  const found = await User.findOneAndUpdate({ email }, { resetTokenHash: sha(token), resetTokenExpires: new Date(Date.now() + 30 * 60_000) });
  // No email provider is configured. In development the link is printed to this server's console only.
  if (found && !env.production) console.log(`[dev] Password reset link: ${env.clientUrl}/reset-password?token=${token}`);
  res.json({ message: 'If that email has an account, a reset link has been issued.' });
});

export const resetPassword = wrap(async (req, res) => {
  const { token, password } = v.reset.parse(req.body);
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha(token), resetTokenExpires: { $gt: new Date() } },
    { passwordHash: await bcrypt.hash(password, 12), $unset: { resetTokenHash: 1, resetTokenExpires: 1 }, $inc: { tokenVersion: 1 } },
  );
  if (!user) throw new HttpError(400, 'This reset link is invalid or has expired');
  res.json({ message: 'Password updated. You can sign in now.' });
});

export const updateProfile = wrap(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user!.id, v.profile.parse(req.body), { new: true });
  res.json({ user: publicUser(user) });
});

export const changePassword = wrap(async (req, res) => {
  const { current, password } = v.changePassword.parse(req.body);
  const user = must(await User.findById(req.user!.id).select('+passwordHash'), 'User');
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new HttpError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(password, 12);
  user.tokenVersion += 1; // signs out other devices
  await user.save();
  signIn(res, user);
  res.json({ ok: true });
});
