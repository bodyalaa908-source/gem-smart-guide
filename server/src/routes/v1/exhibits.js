import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query, tx } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { imageUpload } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import { h } from '../../utils/h.js';
import { pageSchema, offsetOf, meta, like } from '../../utils/pagination.js';
import { logActivity } from '../../services/activity.js';
import * as storage from '../../services/storage.js';
import { optimizeImage } from '../../services/images.js';
import { deepClean } from '../../middleware/sanitize.js';

const router = Router();
const isStaff = (req) => req.user && STAFF.includes(req.user.role);
const t = (n) => z.string().trim().min(1).max(n);
const opt = (n) => z.string().trim().max(n).nullish().transform((v) => (v === '' ? null : v));
const idParam = z.object({ id: z.coerce.number().int().positive() });

const exhibitSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lowercase letters, numbers and dashes').max(100),
  category_id: z.number().int().positive().nullish(),
  location_id: z.number().int().positive().nullish(),
  name_en: t(200), name_ar: t(200),
  description_en: opt(8000), description_ar: opt(8000),
  period_en: opt(200), period_ar: opt(200),
  significance_en: opt(4000), significance_ar: opt(4000),
  location_verified: z.boolean().default(false),
  needs_verification: z.boolean().default(true),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  is_featured: z.boolean().default(false),
});

const SORTS = {
  newest: 'e.created_at DESC', popular: 'e.view_count DESC, e.id', name: 'e.name_en ASC', name_ar: 'e.name_ar ASC', oldest: 'e.created_at ASC',
};

const withImage = (row) => ({ ...row, image_url: storage.publicUrl(row.image_path), image_path: undefined });

// ---------- public list (server-side pagination, filtering, sorting) ----------
router.get('/', validate({ query: z.object({
  ...pageSchema,
  q: z.string().trim().max(100).optional(),
  category: z.string().max(80).optional(),
  period: z.string().trim().max(100).optional(),
  featured: z.enum(['0', '1']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  all: z.enum(['0', '1']).default('0'),
}) }), h(async (req, res) => {
  const { page, limit, q, category, period, featured, status, sort, all } = req.query;
  const where = []; const params = [];
  if (isStaff(req) && all === '1') { if (status) { params.push(status); where.push(`e.status = $${params.length}`); } }
  else where.push(`e.status = 'published'`);
  if (q) { params.push(like(q)); const n = params.length;
    where.push(`(e.name_en ILIKE $${n} OR e.name_ar ILIKE $${n} OR e.description_en ILIKE $${n} OR e.description_ar ILIKE $${n})`); }
  if (category) { params.push(category); where.push(`c.slug = $${params.length}`); }
  if (period) { params.push(like(period)); where.push(`(e.period_en ILIKE $${params.length} OR e.period_ar ILIKE $${params.length})`); }
  if (featured) { params.push(featured === '1'); where.push(`e.is_featured = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const from = `FROM exhibits e LEFT JOIN categories c ON c.id = e.category_id ${w}`;
  const total = (await query(`SELECT count(*)::int n ${from}`, params)).rows[0].n;
  const { rows } = await query(
    `SELECT e.id, e.slug, e.name_en, e.name_ar, e.description_en, e.description_ar, e.period_en, e.period_ar, e.status,
            e.is_featured, e.view_count, e.needs_verification, e.category_id, c.name_en AS category_en, c.name_ar AS category_ar, c.slug AS category_slug,
            (SELECT storage_path FROM exhibit_images i WHERE i.exhibit_id = e.id ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_path
     ${from} ORDER BY ${SORTS[sort]} LIMIT ${limit} OFFSET ${offsetOf(page, limit)}`, params);
  res.json({ data: rows.map(withImage), meta: meta(page, limit, total) });
}));

// ---------- detail (by numeric id or slug) ----------
router.get('/:key', h(async (req, res) => {
  const key = req.params.key;
  const byId = /^\d+$/.test(key);
  const { rows } = await query(
    `SELECT e.*, c.name_en AS category_en, c.name_ar AS category_ar, c.slug AS category_slug,
            l.name_en AS location_name_en, l.name_ar AS location_name_ar, l.slug AS location_slug
     FROM exhibits e LEFT JOIN categories c ON c.id = e.category_id LEFT JOIN museum_locations l ON l.id = e.location_id
     WHERE ${byId ? 'e.id' : 'e.slug'} = $1`, [byId ? Number(key) : key]);
  const e = rows[0];
  if (!e || (e.status !== 'published' && !isStaff(req))) throw new HttpError(404, 'Exhibit not found');
  if (!isStaff(req)) await query('UPDATE exhibits SET view_count = view_count + 1 WHERE id = $1', [e.id]);

  const [imgs, audio, related, qr] = await Promise.all([
    query('SELECT id, storage_path, alt_en, alt_ar, credit, is_primary FROM exhibit_images WHERE exhibit_id=$1 ORDER BY is_primary DESC, sort_order, id', [e.id]),
    query('SELECT id, lang, storage_path, duration_seconds, transcript FROM audio_guides WHERE exhibit_id=$1', [e.id]),
    query(`SELECT x.id, x.slug, x.name_en, x.name_ar,
             (SELECT storage_path FROM exhibit_images i WHERE i.exhibit_id=x.id ORDER BY is_primary DESC, id LIMIT 1) AS image_path
           FROM exhibits x WHERE x.status='published' AND x.id <> $1 AND x.category_id IS NOT DISTINCT FROM $2 ORDER BY x.view_count DESC LIMIT 4`, [e.id, e.category_id]),
    query('SELECT code FROM qr_codes WHERE exhibit_id=$1', [e.id]),
  ]);
  const showLocation = e.location_verified && e.location_id;
  res.json({
    ...e,
    location_id: showLocation ? e.location_id : null,
    location_name_en: showLocation ? e.location_name_en : null, location_name_ar: showLocation ? e.location_name_ar : null,
    location_slug: showLocation ? e.location_slug : null,
    images: imgs.rows.map((i) => ({ id: i.id, url: storage.publicUrl(i.storage_path), alt_en: i.alt_en, alt_ar: i.alt_ar, credit: i.credit, is_primary: i.is_primary })),
    audio: audio.rows.map((a) => ({ id: a.id, lang: a.lang, url: storage.publicUrl(a.storage_path), duration_seconds: a.duration_seconds, transcript: a.transcript })),
    related: related.rows.map(withImage),
    qr_code: isStaff(req) ? qr.rows[0]?.code ?? null : undefined,
  });
}));

// ---------- staff management ----------
router.post('/', requireRole(...STAFF), validate({ body: exhibitSchema }), h(async (req, res) => {
  const d = req.body; const keys = Object.keys(d);
  const { rows } = await query(
    `INSERT INTO exhibits (${keys.map((k) => `"${k}"`).join(',')}, created_by) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}, $${keys.length + 1}) RETURNING *`,
    [...keys.map((k) => d[k]), req.user.id]);
  await logActivity(req, 'exhibit.create', 'exhibits', rows[0].id);
  res.status(201).json(rows[0]);
}));

router.put('/:id', requireRole(...STAFF), validate({ params: idParam, body: exhibitSchema.partial() }), h(async (req, res) => {
  const keys = Object.keys(req.body);
  if (!keys.length) throw new HttpError(400, 'No fields to update');
  const { rows } = await query(
    `UPDATE exhibits SET ${keys.map((k, i) => `"${k}" = $${i + 1}`).join(',')} WHERE id = $${keys.length + 1} RETURNING *`,
    [...keys.map((k) => req.body[k]), req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Exhibit not found');
  await logActivity(req, 'exhibit.update', 'exhibits', rows[0].id);
  res.json(rows[0]);
}));

router.delete('/:id', requireRole(...STAFF), validate({ params: idParam }), h(async (req, res) => {
  const files = await query(
    `SELECT storage_path FROM exhibit_images WHERE exhibit_id=$1 UNION SELECT storage_path FROM audio_guides WHERE exhibit_id=$1`, [req.params.id]);
  const { rowCount } = await query('DELETE FROM exhibits WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new HttpError(404, 'Exhibit not found');
  await storage.remove('public', files.rows.map((f) => f.storage_path));
  await logActivity(req, 'exhibit.delete', 'exhibits', req.params.id);
  res.status(204).end();
}));

// ---------- images ----------
router.post('/:id/images', requireRole(...STAFF), uploadLimiter, validate({ params: idParam }), imageUpload, h(async (req, res) => {
  const ex = (await query('SELECT id FROM exhibits WHERE id=$1', [req.params.id])).rows[0];
  if (!ex) throw new HttpError(404, 'Exhibit not found');
  const alt = z.object({ alt_en: opt(200), alt_ar: opt(200), credit: opt(200) }).parse(deepClean(req.body)); // multipart fields bypass the JSON sanitiser
  const img = await optimizeImage(req.file.buffer, req.file.detected);
  const path = `exhibits/${ex.id}/${randomUUID()}.${img.ext}`;
  await storage.upload('public', path, img.buffer, img.mime);
  const row = await tx(async (c) => {
    const first = (await c.query('SELECT count(*)::int n FROM exhibit_images WHERE exhibit_id=$1', [ex.id])).rows[0].n === 0;
    return (await c.query(
      `INSERT INTO exhibit_images (exhibit_id, storage_path, alt_en, alt_ar, credit, is_primary) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [ex.id, path, alt.alt_en ?? null, alt.alt_ar ?? null, alt.credit ?? null, first])).rows[0];
  });
  await logActivity(req, 'exhibit.image_add', 'exhibits', ex.id);
  res.status(201).json({ ...row, url: storage.publicUrl(row.storage_path) });
}));

router.patch('/:id/images/:imageId/primary', requireRole(...STAFF),
  validate({ params: idParam.extend({ imageId: z.coerce.number().int().positive() }) }), h(async (req, res) => {
    await tx(async (c) => {
      const ok = (await c.query('SELECT 1 FROM exhibit_images WHERE id=$1 AND exhibit_id=$2', [req.params.imageId, req.params.id])).rowCount;
      if (!ok) throw new HttpError(404, 'Image not found');
      await c.query('UPDATE exhibit_images SET is_primary = FALSE WHERE exhibit_id=$1', [req.params.id]);
      await c.query('UPDATE exhibit_images SET is_primary = TRUE WHERE id=$1', [req.params.imageId]);
    });
    res.status(204).end();
  }));

router.delete('/:id/images/:imageId', requireRole(...STAFF),
  validate({ params: idParam.extend({ imageId: z.coerce.number().int().positive() }) }), h(async (req, res) => {
    const { rows } = await query('DELETE FROM exhibit_images WHERE id=$1 AND exhibit_id=$2 RETURNING storage_path, is_primary', [req.params.imageId, req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Image not found');
    await storage.remove('public', [rows[0].storage_path]);
    if (rows[0].is_primary) await query(
      `UPDATE exhibit_images SET is_primary=TRUE WHERE id = (SELECT id FROM exhibit_images WHERE exhibit_id=$1 ORDER BY sort_order, id LIMIT 1)`, [req.params.id]);
    res.status(204).end();
  }));

export default router;
