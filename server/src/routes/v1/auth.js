import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireAuth, signToken, cookieOptions, COOKIE } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { h } from '../../utils/h.js';
import { logActivity } from '../../services/activity.js';

const router = Router();
const publicUser = (u) => ({ id: u.id, email: u.email, full_name: u.full_name, role: u.role, preferred_lang: u.preferred_lang });
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 4); // keeps login timing similar for unknown emails

export const passwordRule = z.string().min(8, 'At least 8 characters').max(72);

router.post('/register', authLimiter, validate({ body: z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: passwordRule,
  full_name: z.string().trim().min(2).max(100),
  preferred_lang: z.enum(['en', 'ar']).default('en'),
}) }), h(async (req, res) => {
  const { email, password, full_name, preferred_lang } = req.body;
  const hash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  // Public registration can only ever create a visitor.
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, full_name, preferred_lang, role_id)
     SELECT $1,$2,$3,$4, id FROM roles WHERE name='visitor'
     RETURNING id, email, full_name, preferred_lang`, [email, hash, full_name, preferred_lang]);
  const user = { ...rows[0], role: 'visitor' };
  res.cookie(COOKIE, signToken(user), cookieOptions());
  req.user = user;
  await logActivity(req, 'auth.register', 'users', user.id);
  res.status(201).json({ user: publicUser(user) });
}));

router.post('/login', authLimiter, validate({ body: z.object({
  email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72),
}) }), h(async (req, res) => {
  const { rows } = await query(
    `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE lower(u.email)=$1`, [req.body.email]);
  const u = rows[0];
  const ok = await bcrypt.compare(req.body.password, u?.password_hash ?? DUMMY_HASH);
  if (!u || !ok || !u.is_active) throw new HttpError(401, 'Invalid email or password');
  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [u.id]);
  res.cookie(COOKIE, signToken(u), cookieOptions());
  req.user = u;
  await logActivity(req, 'auth.login', 'users', u.id);
  res.json({ user: publicUser(u) });
}));

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined });
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
