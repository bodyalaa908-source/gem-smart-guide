import { Router } from 'express';
import QRCode from 'qrcode';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/errorHandler.js';
import { requireRole, STAFF } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { h } from '../../utils/h.js';

const router = Router();
const idParam = z.object({ id: z.coerce.number().int().positive() });
const urlFor = (code) => `${env.CLIENT_ORIGIN.replace(/\/$/, '')}/qr/${code}`;

// Public: what a scanned QR resolves to. Always a real, published exhibit record.
router.get('/resolve/:code', validate({ params: z.object({ code: z.string().regex(/^[a-f0-9]{8,64}$/) }) }), h(async (req, res) => {
  const { rows } = await query(
    `UPDATE qr_codes q SET scan_count = scan_count + 1 FROM exhibits e
     WHERE q.code = $1 AND e.id = q.exhibit_id AND e.status = 'published' RETURNING e.id, e.slug`, [req.params.code]);
  if (!rows[0]) throw new HttpError(404, 'QR code not found');
  res.json({ exhibit_id: rows[0].id, slug: rows[0].slug, path: `/exhibits/${rows[0].slug}` });
}));

router.get('/exhibit/:id', requireRole(...STAFF), validate({ params: idParam }), h(async (req, res) => {
  const { rows } = await query('SELECT code, scan_count FROM qr_codes WHERE exhibit_id=$1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'No QR code for this exhibit');
  res.json({ code: rows[0].code, url: urlFor(rows[0].code), scan_count: rows[0].scan_count });
}));

router.post('/exhibit/:id', requireRole(...STAFF), validate({ params: idParam }), h(async (req, res) => {
  if (!(await query('SELECT 1 FROM exhibits WHERE id=$1', [req.params.id])).rowCount) throw new HttpError(404, 'Exhibit not found');
  const code = randomUUID().replace(/-/g, '');
  const { rows } = await query(
    `INSERT INTO qr_codes (exhibit_id, code) VALUES ($1,$2)
     ON CONFLICT (exhibit_id) DO UPDATE SET code=EXCLUDED.code, scan_count=0 RETURNING code`, [req.params.id, code]);
  res.status(201).json({ code: rows[0].code, url: urlFor(rows[0].code) });
}));

router.get('/exhibit/:id/image', requireRole(...STAFF), validate({ params: idParam }), h(async (req, res) => {
  const { rows } = await query('SELECT code FROM qr_codes WHERE exhibit_id=$1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'No QR code for this exhibit');
  const png = await QRCode.toBuffer(urlFor(rows[0].code), { type: 'png', width: 512, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#101B2A', light: '#FFFFFF' } });
  res.set({ 'Content-Type': 'image/png', 'Content-Disposition': `inline; filename="qr-${req.params.id}.png"` }).send(png);
}));

export default router;
