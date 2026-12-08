import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta } from '../../utils/pagination.js';
import * as storage from '../../services/storage.js';

const router = Router();
router.use(requireAuth);
const idParam = z.object({ exhibitId: z.coerce.number().int().positive() });

// Just the ids: lets every exhibit card show its heart state with one request.
router.get('/ids', h(async (req, res) => {
  const { rows } = await query('SELECT exhibit_id FROM favorites WHERE user_id = $1', [req.user.id]);
  res.json({ ids: rows.map((r) => r.exhibit_id) });
}));

router.get('/', validate({ query: z.object({ ...pageSchema }) }), h(async (req, res) => {
  const { page, limit } = req.query;
  const total = (await query(
    `SELECT count(*)::int n FROM favorites f JOIN exhibits e ON e.id = f.exhibit_id WHERE f.user_id = $1 AND e.status = 'published'`, [req.user.id])).rows[0].n;
  const { rows } = await query(
    `SELECT e.id, e.slug, e.name_en, e.name_ar, e.period_en, e.period_ar, e.is_featured, e.needs_verification,
            c.name_en AS category_en, c.name_ar AS category_ar, f.created_at AS favorited_at,
            (SELECT storage_path FROM exhibit_images i WHERE i.exhibit_id = e.id ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_path
     FROM favorites f JOIN exhibits e ON e.id = f.exhibit_id LEFT JOIN categories c ON c.id = e.category_id
     WHERE f.user_id = $1 AND e.status = 'published'
     ORDER BY f.created_at DESC LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, [req.user.id]);
  res.json({ data: rows.map(({ image_path, ...r }) => ({ ...r, image_url: storage.publicUrl(image_path) })), meta: meta(page, limit, total) });
}));

// Idempotent: favouriting twice is not an error.
router.put('/:exhibitId', validate({ params: idParam }), h(async (req, res) => {
  const ex = (await query(`SELECT id FROM exhibits WHERE id = $1 AND status = 'published'`, [req.params.exhibitId])).rows[0];
  if (!ex) throw new HttpError(404, 'Exhibit not found');
  await query('INSERT INTO favorites (user_id, exhibit_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.user.id, ex.id]);
  res.json({ exhibit_id: ex.id, favorited: true });
}));

router.delete('/:exhibitId', validate({ params: idParam }), h(async (req, res) => {
  await query('DELETE FROM favorites WHERE user_id = $1 AND exhibit_id = $2', [req.user.id, req.params.exhibitId]);
  res.status(204).end();
}));

export default router;
