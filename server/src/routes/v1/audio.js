import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { audioUpload } from '../../middleware/upload.js';
import { uploadLimiter } from '../../middleware/rateLimit.js';
import { h } from '../../utils/h.js';
import { logActivity } from '../../services/activity.js';
import * as storage from '../../services/storage.js';

const router = Router();

router.get('/exhibit/:id', validate({ params: z.object({ id: z.coerce.number().int().positive() }) }), h(async (req, res) => {
  const { rows } = await query('SELECT id, lang, storage_path, duration_seconds, transcript FROM audio_guides WHERE exhibit_id=$1', [req.params.id]);
  res.json({ audio: rows.map(({ storage_path, ...a }) => ({ ...a, url: storage.publicUrl(storage_path) })) });
}));

// Upload / replace the narration for one language of one exhibit.
router.post('/exhibit/:id', requireRole(...STAFF), uploadLimiter,
  validate({ params: z.object({ id: z.coerce.number().int().positive() }) }), audioUpload, h(async (req, res) => {
    const b = z.object({ lang: z.enum(['en', 'ar']), duration_seconds: z.coerce.number().int().min(1).max(36000).optional(), transcript: z.string().max(10000).optional() }).parse(req.body);
    if (!(await query('SELECT 1 FROM exhibits WHERE id=$1', [req.params.id])).rowCount) throw new HttpError(404, 'Exhibit not found');
    const old = (await query('SELECT storage_path FROM audio_guides WHERE exhibit_id=$1 AND lang=$2', [req.params.id, b.lang])).rows[0];
    const path = `audio/${req.params.id}/${b.lang}-${randomUUID()}.${req.file.detected.ext}`;
    await storage.upload('public', path, req.file.buffer, req.file.detected.mime);
    const { rows } = await query(
      `INSERT INTO audio_guides (exhibit_id, lang, storage_path, duration_seconds, transcript) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (exhibit_id, lang) DO UPDATE SET storage_path=EXCLUDED.storage_path, duration_seconds=EXCLUDED.duration_seconds, transcript=EXCLUDED.transcript
       RETURNING id, exhibit_id, lang, duration_seconds, transcript`,
      [req.params.id, b.lang, path, b.duration_seconds ?? null, b.transcript ?? null]);
    if (old) await storage.remove('public', [old.storage_path]);
    await logActivity(req, 'audio.upload', 'audio_guides', rows[0].id);
    res.status(201).json({ ...rows[0], url: storage.publicUrl(path) });
  }));

router.delete('/:id', requireRole(...STAFF), validate({ params: z.object({ id: z.coerce.number().int().positive() }) }), h(async (req, res) => {
  const { rows } = await query('DELETE FROM audio_guides WHERE id=$1 RETURNING storage_path', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Audio guide not found');
  await storage.remove('public', [rows[0].storage_path]);
  res.status(204).end();
}));

export default router;
