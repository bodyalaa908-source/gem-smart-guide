import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta } from '../../utils/pagination.js';

const router = Router();
router.use(requireRole(...STAFF));

router.get('/stats', h(async (req, res) => {
  const [totals, topSearches, topExhibits, perDay, scans, activity] = await Promise.all([
    query(`SELECT
      (SELECT count(*)::int FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='visitor') AS visitors,
      (SELECT count(*)::int FROM exhibits) AS artifacts, (SELECT count(*)::int FROM faqs) AS faqs,
      (SELECT count(*)::int FROM facilities) AS facilities, (SELECT count(*)::int FROM hieroglyphic_scans) AS scans,
      (SELECT count(*)::int FROM translations WHERE status='pending_review') AS pending_reviews,
      (SELECT count(*)::int FROM contact_messages WHERE status='new') AS new_messages`),
    query(`SELECT normalized_query AS query, count(*)::int AS count FROM search_logs
           WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY count DESC, 1 LIMIT 10`),
    query(`SELECT id, slug, name_en, name_ar, view_count FROM exhibits ORDER BY view_count DESC, id LIMIT 5`),
    query(`SELECT to_char(d, 'YYYY-MM-DD') AS day, count(s.id)::int AS count
           FROM generate_series(current_date - 13, current_date, '1 day') d
           LEFT JOIN search_logs s ON s.created_at::date = d GROUP BY d ORDER BY d`),
    query(`SELECT status, count(*)::int AS count FROM hieroglyphic_scans GROUP BY status ORDER BY status`),
    query(`SELECT a.id, a.action, a.entity_type, a.entity_id, a.created_at, u.email AS user_email
           FROM user_activity a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 10`),
  ]);
  res.json({ totals: totals.rows[0], topSearches: topSearches.rows, topExhibits: topExhibits.rows,
    searchesPerDay: perDay.rows, scansByStatus: scans.rows, recentActivity: activity.rows });
}));

router.get('/messages', validate({ query: z.object({ ...pageSchema, status: z.enum(['new', 'read', 'replied', 'archived']).optional() }) }), h(async (req, res) => {
  const { page, limit, status } = req.query;
  const params = status ? [status] : []; const w = status ? 'WHERE status = $1' : '';
  const total = (await query(`SELECT count(*)::int n FROM contact_messages ${w}`, params)).rows[0].n;
  const { rows } = await query(`SELECT * FROM contact_messages ${w} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, params);
  res.json({ data: rows, meta: meta(page, limit, total) });
}));

router.patch('/messages/:id', validate({ params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ status: z.enum(['new', 'read', 'replied', 'archived']) }) }), h(async (req, res) => {
  const { rows } = await query('UPDATE contact_messages SET status=$1 WHERE id=$2 RETURNING *', [req.body.status, req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Message not found');
  res.json(rows[0]);
}));

export default router;
