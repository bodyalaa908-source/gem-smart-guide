import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { HttpError } from './errorHandler.js';
import { h } from '../utils/h.js';

export const COOKIE = 'gem_token';
export const STAFF = ['staff', 'super_admin'];

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.COOKIE_SAMESITE,
  maxAge: 7 * 24 * 3600 * 1000,
  path: '/',
});

export const signToken = (user) => jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: '7d' });

export async function userFromToken(token) {
  if (!token) return null;
  try {
    const p = jwt.verify(token, env.JWT_SECRET);
    const { rows } = await query(
      `SELECT u.id, u.email, u.full_name, u.preferred_lang, u.is_active, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1`, [p.sub]);
    return rows[0]?.is_active ? rows[0] : null;
  } catch { return null; }
}

// Loads the current user (if any) on every request. Role is read from the DB each time,
// so demoting/deactivating a user takes effect immediately.
export const attachUser = h(async (req, res, next) => {
  req.user = await userFromToken(req.cookies?.[COOKIE]);
  next();
});

export const requireAuth = (req, res, next) =>
  req.user ? next() : next(new HttpError(401, 'Authentication required'));

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new HttpError(401, 'Authentication required'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'You do not have permission to do this'));
  next();
};

// Cookie auth + cross-site deployment => require a custom header on state-changing calls.
// Browsers cannot send it cross-origin without a CORS preflight, which only our client origin passes.
export const csrfGuard = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'gem-web') return next(new HttpError(403, 'Missing CSRF header'));
  next();
};
