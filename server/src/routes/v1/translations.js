import { Router } from 'express';
import { z } from 'zod';
import { query, tx } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta } from '../../utils/pagination.js';
import { logActivity } from '../../services/activity.js';
import { emitToUser } from '../../sockets/index.js';
import { loadScan } from './hieroglyphics.js';
import * as storage from '../../services/storage.js';

const router = Router();
router.use(requireRole(...STAFF));

// Queue of machine-produced translations waiting for a human decision.
router.get('/review-queue', validate({ query: z.object({ ...pageSchema, status: z.enum(['pending_review', 'approved', 'rejected']).default('pending_review') }) }),
  h(async (req, res) => {
    const { page, limit, status } = req.query;
    const total = (await query('SELECT count(*)::int n FROM translations WHERE status=$1', [status])).rows[0].n;
    const { rows } = await query(
      `SELECT t.id, t.scan_id, t.status, t.provider, t.overall_confidence, t.translation_en, t.created_at, s.quality_warning,
              s.original_image_path, u.email AS submitted_by
       FROM translations t JOIN hieroglyphic_scans s ON s.id = t.scan_id LEFT JOIN users u ON u.id = s.user_id
       WHERE t.status = $1 ORDER BY t.created_at ASC LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, [status]);
    const data = await Promise.all(rows.map(async ({ original_image_path, ...r }) => ({ ...r, thumbnail_url: await storage.signedUrl(original_image_path) })));
    res.json({ data, meta: meta(page, limit, total) });
  }));

router.get('/:id', validate({ params: z.object({ id: z.string().uuid() }) }), h(async (req, res) => {
  const { rows } = await query('SELECT scan_id FROM translations WHERE id=$1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Translation not found');
  res.json(await loadScan(rows[0].scan_id, req.user));
}));

const review = z.object({
  decision: z.enum(['approved', 'rejected', 'corrected']),
  notes: z.string().trim().max(1000).nullish(),
  corrected_en: z.string().trim().max(3000).nullish(),
  corrected_ar: z.string().trim().max(3000).nullish(),
  corrected_transliteration: z.string().trim().max(2000).nullish(),
}).refine((d) => d.decision !== 'corrected' || d.corrected_en || d.corrected_ar, { message: 'Provide a corrected translation (English or Arabic)', path: ['corrected_en'] });

router.post('/:id/review', validate({ params: z.object({ id: z.string().uuid() }), body: review }), h(async (req, res) => {
  const d = req.body;
  const out = await tx(async (c) => {
    const t = (await c.query('SELECT * FROM translations WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
    if (!t) throw new HttpError(404, 'Translation not found');
    if (d.decision === 'approved' && !t.translation_en && !t.translation_ar) {
      throw new HttpError(400, 'Nothing to approve: no translation text. Use "corrected" to enter one, or reject.');
    }
    await c.query(
      `INSERT INTO translation_reviews (translation_id, reviewer_id, decision, notes, corrected_en, corrected_ar) VALUES ($1,$2,$3,$4,$5,$6)`,
      [t.id, req.user.id, d.decision, d.notes ?? null, d.corrected_en ?? null, d.corrected_ar ?? null]);
    if (d.decision === 'corrected') {
      await c.query(
        `UPDATE translations SET translation_en=$2, translation_ar=$3, transliteration=COALESCE($4, transliteration), status='approved' WHERE id=$1`,
        [t.id, d.corrected_en ?? null, d.corrected_ar ?? null, d.corrected_transliteration ?? null]);
    } else {
      await c.query('UPDATE translations SET status=$2 WHERE id=$1', [t.id, d.decision]);
    }
    const scan = (await c.query(`UPDATE hieroglyphic_scans SET status='completed' WHERE id=$1 RETURNING user_id, id`, [t.scan_id])).rows[0];
    return { translationId: t.id, scan, status: d.decision === 'rejected' ? 'rejected' : 'approved' };
  });
  await logActivity(req, 'translation.review', 'translations', out.translationId, { decision: d.decision });
  emitToUser(out.scan.user_id, 'translation:reviewed', { scanId: out.scan.id, status: out.status });
  res.json({ id: out.translationId, status: out.status });
}));

export default router;
