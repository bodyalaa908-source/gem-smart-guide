import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireAuth, requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { imageUpload } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta, like } from '../../utils/pagination.js';
import { logActivity } from '../../services/activity.js';
import * as storage from '../../services/storage.js';
import { wakeWorker } from '../../jobs/scanWorker.js';
import { makeCrud } from './crud.js';
import { glyphOf } from '../../utils/gardiner.js';

const router = Router();
const isStaff = (u) => u && STAFF.includes(u.role);
const uuid = z.object({ id: z.string().uuid() });

// ---------- scans ----------
router.post('/scans', requireAuth, uploadLimiter, imageUpload, h(async (req, res) => {
  const path = `scans/${req.user.id}/${randomUUID()}.${req.file.detected.ext}`;
  await storage.upload('private', path, req.file.buffer, req.file.detected.mime);
  const { rows } = await query(
    `INSERT INTO hieroglyphic_scans (user_id, original_image_path, status) VALUES ($1,$2,'queued') RETURNING id, status, created_at`, [req.user.id, path]);
  await logActivity(req, 'scan.create', 'hieroglyphic_scans', rows[0].id);
  wakeWorker();
  res.status(202).json(rows[0]); // processing continues in the background; progress arrives via WebSocket / polling
}));

router.get('/scans', requireAuth, validate({ query: z.object({ ...pageSchema, saved: z.enum(['0', '1']).optional() }) }), h(async (req, res) => {
  const { page, limit, saved } = req.query;
  const params = [req.user.id]; let w = 'WHERE s.user_id = $1';
  if (saved) { params.push(saved === '1'); w += ` AND s.is_saved = $${params.length}`; }
  const total = (await query(`SELECT count(*)::int n FROM hieroglyphic_scans s ${w}`, params)).rows[0].n;
  const { rows } = await query(
    `SELECT s.id, s.status, s.is_saved, s.quality_warning, s.created_at, s.original_image_path,
            t.status AS translation_status, t.overall_confidence, t.translation_en, t.translation_ar
     FROM hieroglyphic_scans s LEFT JOIN translations t ON t.scan_id = s.id ${w}
     ORDER BY s.created_at DESC LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, params);
  const data = await Promise.all(rows.map(async ({ original_image_path, ...r }) => ({
    ...r,
    translation_en: r.translation_status === 'rejected' ? null : r.translation_en,
    translation_ar: r.translation_status === 'rejected' ? null : r.translation_ar,
    thumbnail_url: await storage.signedUrl(original_image_path, 3600),
  })));
  res.json({ data, meta: meta(page, limit, total) });
}));

export async function loadScan(id, user) {
  const { rows } = await query('SELECT * FROM hieroglyphic_scans WHERE id = $1', [id]);
  const s = rows[0];
  if (!s || (s.user_id !== user.id && !isStaff(user))) throw new HttpError(404, 'Scan not found'); // 404 hides existence
  const [symbols, tr] = await Promise.all([
    query(`SELECT d.reading_order, d.confidence, d.is_uncertain, d.raw_code, d.raw_transliteration, d.raw_meaning,
                  sd.gardiner_code, sd.transliteration, sd.unicode_char, sd.meaning_en, sd.meaning_ar, sd.description_en, sd.description_ar, sd.review_status
           FROM detected_symbols d LEFT JOIN symbol_dictionary sd ON sd.id = d.symbol_id WHERE d.scan_id = $1 ORDER BY d.reading_order`, [id]),
    query('SELECT * FROM translations WHERE scan_id = $1', [id]),
  ]);
  let translation = tr.rows[0] ?? null;
  let sources = [], reviews = [];
  if (translation) {
    [sources, reviews] = (await Promise.all([
      query('SELECT title, author, url, citation FROM translation_sources WHERE translation_id=$1', [translation.id]),
      query(`SELECT r.decision, r.notes, r.created_at, u.full_name AS reviewer FROM translation_reviews r
             LEFT JOIN users u ON u.id = r.reviewer_id WHERE r.translation_id=$1 ORDER BY r.created_at DESC`, [translation.id]),
    ])).map((r) => r.rows);
    if (translation.status === 'rejected' && !isStaff(user)) {
      translation = { ...translation, transliteration: null, translation_en: null, translation_ar: null, context_en: null, context_ar: null };
    }
  }
  return {
    id: s.id, status: s.status, is_saved: s.is_saved, quality_warning: s.quality_warning, error_message: s.error_message,
    region_bbox: s.region_bbox, created_at: s.created_at, owner_id: s.user_id,
    original_url: await storage.signedUrl(s.original_image_path),
    processed_url: await storage.signedUrl(s.processed_image_path),
    symbols: symbols.rows.map(({ unicode_char, ...y }) => ({ ...y, glyph: unicode_char || glyphOf(y.gardiner_code || y.raw_code) })),
    translation, sources,
    reviews: reviews.map((r) => ({ ...r, notes: isStaff(user) || user.id === s.user_id ? r.notes : null })),
  };
}

router.get('/scans/:id', requireAuth, validate({ params: uuid }), h(async (req, res) => res.json(await loadScan(req.params.id, req.user))));

router.patch('/scans/:id/save', requireAuth, validate({ params: uuid, body: z.object({ saved: z.boolean() }) }), h(async (req, res) => {
  const { rows } = await query('UPDATE hieroglyphic_scans SET is_saved=$1 WHERE id=$2 AND user_id=$3 RETURNING id, is_saved',
    [req.body.saved, req.params.id, req.user.id]);
  if (!rows[0]) throw new HttpError(404, 'Scan not found');
  res.json(rows[0]);
}));

router.delete('/scans/:id', requireAuth, validate({ params: uuid }), h(async (req, res) => {
  const { rows } = await query('DELETE FROM hieroglyphic_scans WHERE id=$1 AND user_id=$2 RETURNING original_image_path, processed_image_path',
    [req.params.id, req.user.id]);
  if (!rows[0]) throw new HttpError(404, 'Scan not found');
  await storage.remove('private', [rows[0].original_image_path, rows[0].processed_image_path]);
  await logActivity(req, 'scan.delete', 'hieroglyphic_scans', req.params.id);
  res.status(204).end();
}));

// ---------- symbol dictionary ----------
const dict = makeCrud({
  table: 'symbol_dictionary', entity: 'symbol',
  create: z.object({
    gardiner_code: z.string().trim().regex(/^[A-Z]{1,2}\d{1,3}[A-Za-z]?$/, 'e.g. G1, Aa1, M17').max(8),
    unicode_char: z.string().max(8).nullish(),
    sign_type: z.enum(['uniliteral', 'biliteral', 'triliteral', 'logogram', 'determinative', 'other']),
    transliteration: z.string().trim().max(40).nullish(),
    meaning_en: z.string().trim().max(300).nullish(), meaning_ar: z.string().trim().max(300).nullish(),
    description_en: z.string().trim().max(500).nullish(), description_ar: z.string().trim().max(500).nullish(),
    reference: z.string().trim().max(500).nullish(),
  }),
  searchCols: ['gardiner_code', 'transliteration', 'meaning_en', 'meaning_ar', 'description_en'],
  filters: {
    sign_type: { type: z.enum(['uniliteral', 'biliteral', 'triliteral', 'logogram', 'determinative', 'other']), sql: (i) => `sign_type = $${i}` },
    review_status: { type: z.enum(['pending', 'verified', 'rejected']), sql: (i) => `review_status = $${i}` },
  },
  sorts: { code: 'gardiner_code', newest: 'created_at DESC' }, defaultSort: 'code',
});
router.use('/symbols', dict);

router.patch('/symbols/:id/review', requireRole(...STAFF),
  validate({ params: z.object({ id: z.coerce.number().int().positive() }), body: z.object({ review_status: z.enum(['pending', 'verified', 'rejected']) }) }),
  h(async (req, res) => {
    const { rows } = await query(
      'UPDATE symbol_dictionary SET review_status=$1, reviewed_by=$2, reviewed_at=now() WHERE id=$3 RETURNING *',
      [req.body.review_status, req.user.id, req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Symbol not found');
    await logActivity(req, 'symbol.review', 'symbol_dictionary', rows[0].id, { status: req.body.review_status });
    res.json(rows[0]);
  }));

export default router;
