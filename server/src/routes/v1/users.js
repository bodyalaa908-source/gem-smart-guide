import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta, like } from '../../utils/pagination.js';
import { passwordRule } from './auth.js';
import { logActivity } from '../../services/activity.js';

const router = Router();

router.patch('/me', requireAuth, validate({ body: z.object({
  full_name: z.string().trim().min(2).max(100).optional(), preferred_lang: z.enum(['en', 'ar']).optional(),
}) }), h(async (req, res) => {
  const keys = Object.keys(req.body);
  if (!keys.length) throw new HttpError(400, 'No fields to update');
  const { rows } = await query(
    `UPDATE users SET ${keys.map((k, i) => `${k}=$${i + 1}`).join(',')} WHERE id=$${keys.length + 1}
     RETURNING id, email, full_name, preferred_lang`, [...keys.map((k) => req.body[k]), req.user.id]);
  res.json({ user: { ...rows[0], role: req.user.role } });
}));

router.post('/me/password', requireAuth, validate({ body: z.object({
  current_password: z.string().min(1).max(72), new_password: passwordRule,
}) }), h(async (req, res) => {
  const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
  if (!(await bcrypt.compare(req.body.current_password, rows[0].password_hash))) throw new HttpError(400, 'Current password is incorrect');
  await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(req.body.new_password, env.BCRYPT_ROUNDS), req.user.id]);
  await logActivity(req, 'auth.password_change', 'users', req.user.id);
  res.status(204).end();
}));

router.get('/', requireRole('super_admin'), validate({ query: z.object({
  ...pageSchema, q: z.string().trim().max(100).optional(), role: z.enum(['super_admin', 'staff', 'visitor']).optional(),
}) }), h(async (req, res) => {
  const { page, limit, q, role } = req.query;
  const where = []; const params = [];
  if (q) { params.push(like(q)); where.push(`(u.email ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`); }
  if (role) { params.push(role); where.push(`r.name = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = (await query(`SELECT count(*)::int n FROM users u JOIN roles r ON r.id=u.role_id ${w}`, params)).rows[0].n;
  const { rows } = await query(
    `SELECT u.id, u.email, u.full_name, u.is_active, u.created_at, u.last_login_at, r.name AS role
     FROM users u JOIN roles r ON r.id=u.role_id ${w} ORDER BY u.created_at DESC LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, params);
  res.json({ data: rows, meta: meta(page, limit, total) });
}));

router.patch('/:id', requireRole('super_admin'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ role: z.enum(['super_admin', 'staff', 'visitor']).optional(), is_active: z.boolean().optional() }),
}), h(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot change your own role or status');
  const { role, is_active } = req.body;
  if (role === undefined && is_active === undefined) throw new HttpError(400, 'No fields to update');
  const { rows } = await query(
    `UPDATE users SET role_id = COALESCE((SELECT id FROM roles WHERE name=$1), role_id), is_active = COALESCE($2, is_active)
     WHERE id=$3 RETURNING id, email, full_name, is_active, (SELECT name FROM roles WHERE id=role_id) AS role`,
    [role ?? null, is_active ?? null, req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'User not found');
  await logActivity(req, 'user.update', 'users', req.params.id, { role, is_active });
  res.json(rows[0]);
}));

export default router;
