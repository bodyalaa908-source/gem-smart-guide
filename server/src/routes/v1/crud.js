import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta, like } from '../../utils/pagination.js';
import { logActivity } from '../../services/activity.js';

const isStaff = (req) => req.user && STAFF.includes(req.user.role);

/**
 * Builds list/get/create/update/delete routes for a simple table.
 * Column names only ever come from the zod schemas below (never from user input).
 */
export function makeCrud({ table, entity, create, searchCols = [], filters = {}, sorts, defaultSort, publicWhere = null, transform }) {
  const update = create.partial();
  const router = Router();
  const sortKeys = Object.keys(sorts);

  router.get('/', validate({ query: z.object({
    ...pageSchema, q: z.string().trim().max(100).optional(), sort: z.enum(sortKeys).default(defaultSort),
    all: z.enum(['0', '1']).default('0'),
    ...Object.fromEntries(Object.entries(filters).map(([k, f]) => [k, f.type.optional()])),
  }).passthrough() }), h(async (req, res) => {
    const { page, limit, q, sort, all } = req.query;
    const where = []; const params = [];
    if (publicWhere && !(isStaff(req) && all === '1')) where.push(publicWhere);
    if (q && searchCols.length) { params.push(like(q)); where.push('(' + searchCols.map((c) => `${c} ILIKE $${params.length}`).join(' OR ') + ')'); }
    for (const [k, f] of Object.entries(filters)) {
      if (req.query[k] !== undefined) { params.push(req.query[k]); where.push(f.sql(params.length)); }
    }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = (await query(`SELECT count(*)::int AS n FROM ${table} ${w}`, params)).rows[0].n;
    const { rows } = await query(
      `SELECT * FROM ${table} ${w} ORDER BY ${sorts[sort]} LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, params);
    res.json({ data: rows, meta: meta(page, limit, total) });
  }));

  router.get('/:id', validate({ params: z.object({ id: z.coerce.number().int().positive() }) }), h(async (req, res) => {
    const where = publicWhere && !isStaff(req) ? `AND ${publicWhere}` : '';
    const { rows } = await query(`SELECT * FROM ${table} WHERE id = $1 ${where}`, [req.params.id]);
    if (!rows[0]) throw new HttpError(404, `${entity} not found`);
    res.json(rows[0]);
  }));

  router.post('/', requireRole(...STAFF), validate({ body: create }), h(async (req, res) => {
    const data = transform ? transform(req.body, req) : req.body;
    const keys = Object.keys(data);
    const { rows } = await query(
      `INSERT INTO ${table} (${keys.map((k) => `"${k}"`).join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`,
      keys.map((k) => data[k]));
    await logActivity(req, `${entity}.create`, table, rows[0].id);
    res.status(201).json(rows[0]);
  }));

  router.put('/:id', requireRole(...STAFF),
    validate({ params: z.object({ id: z.coerce.number().int().positive() }), body: update }), h(async (req, res) => {
      const data = transform ? transform(req.body, req) : req.body;
      const keys = Object.keys(data);
      if (!keys.length) throw new HttpError(400, 'No fields to update');
      const { rows } = await query(
        `UPDATE ${table} SET ${keys.map((k, i) => `"${k}" = $${i + 1}`).join(',')} WHERE id = $${keys.length + 1} RETURNING *`,
        [...keys.map((k) => data[k]), req.params.id]);
      if (!rows[0]) throw new HttpError(404, `${entity} not found`);
      await logActivity(req, `${entity}.update`, table, rows[0].id);
      res.json(rows[0]);
    }));

  router.delete('/:id', requireRole(...STAFF), validate({ params: z.object({ id: z.coerce.number().int().positive() }) }), h(async (req, res) => {
    const { rowCount } = await query(`DELETE FROM ${table} WHERE id = $1`, [req.params.id]);
    if (!rowCount) throw new HttpError(404, `${entity} not found`);
    await logActivity(req, `${entity}.delete`, table, req.params.id);
    res.status(204).end();
  }));

  return router;
}
