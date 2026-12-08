import { query, tx } from '../config/db.js';
import * as storage from './storage.js';
import { getProvider } from './providers/index.js';
import { emitToUser, emitToStaff } from '../sockets/index.js';
import { mergeResults } from './providers/mergeResults.js';
import { env } from '../config/env.js';

const REFERENCES = [
  { title: 'Egyptian Grammar (3rd ed.)', author: 'Alan H. Gardiner', citation: 'Oxford: Griffith Institute, 1957. Source of the Gardiner sign list.', url: null },
  { title: 'Thesaurus Linguae Aegyptiae', author: 'Berlin-Brandenburg Academy of Sciences', citation: 'Online lexical database of Egyptian texts.', url: 'https://thesaurus-linguae-aegyptiae.de' },
];

// Image preparation: auto-orient, normalise contrast, cap size. Region crop comes from the provider.
async function preprocess(buffer) {
  let sharp;
  try { sharp = (await import('sharp')).default; } catch { return { buffer, mediaType: 'image/jpeg', warning: null, sharp: null }; }
  const img = sharp(buffer).rotate();
  const meta = await img.metadata();
  const stats = await sharp(buffer).stats();
  const lowContrast = stats.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 3 < 25;
  const small = Math.min(meta.width || 0, meta.height || 0) < 300;
  const out = await img.normalise().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
  return { buffer: out, mediaType: 'image/jpeg', warning: small ? 'low_resolution' : lowContrast ? 'low_contrast' : null, sharp };
}

async function crop(prep, bbox) {
  if (!bbox || !prep.sharp) return prep.buffer;
  const m = await prep.sharp(prep.buffer).metadata();
  const left = Math.max(0, Math.round(bbox.x * m.width));
  const top = Math.max(0, Math.round(bbox.y * m.height));
  const width = Math.min(m.width - left, Math.round(bbox.w * m.width));
  const height = Math.min(m.height - top, Math.round(bbox.h * m.height));
  if (width < 20 || height < 20) return prep.buffer;
  return prep.sharp(prep.buffer).extract({ left, top, width, height }).jpeg({ quality: 90 }).toBuffer();
}

// A photo of a wall has many rows of signs and a model reads only a handful when it sees them all at once.
// So tall-ish images are cut into horizontal bands (slightly overlapping, so a sign on the cut is not lost),
// each band is analysed on its own, and the results are merged top to bottom.
async function bandsOf(prep) {
  if (!prep.sharp || env.RECOGNITION_BANDS <= 1) return [prep.buffer];
  const m = await prep.sharp(prep.buffer).metadata();
  if (!m.width || m.height / m.width < 0.35) return [prep.buffer]; // a single line: keep whole
  const n = env.RECOGNITION_BANDS, bandH = Math.ceil(m.height / n), overlap = Math.round(bandH * 0.08);
  const out = [];
  for (let i = 0; i < n; i++) {
    const top = Math.max(0, i * bandH - (i ? overlap : 0));
    const height = Math.min(m.height - top, bandH + (i ? overlap : 0) + (i < n - 1 ? overlap : 0));
    out.push(await prep.sharp(prep.buffer).extract({ left: 0, top, width: m.width, height }).jpeg({ quality: 90 }).toBuffer());
  }
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function analyzeAll(provider, prep, known) {
  const bands = await bandsOf(prep);
  if (bands.length === 1) return provider.analyze({ imageBuffer: bands[0], mediaType: prep.mediaType, knownSigns: known });
  const results = []; let lastErr;
  for (const [i, b] of bands.entries()) {
    for (let attempt = 0; attempt < 2; attempt++) { // one retry: free API tiers allow only a few requests per minute
      try { results.push(await provider.analyze({ imageBuffer: b, mediaType: prep.mediaType, knownSigns: known })); lastErr = null; break; }
      catch (e) { lastErr = e; if (attempt === 0) await sleep(12_000); }
    }
    if (lastErr && !results.length && i === bands.length - 1) throw lastErr;
  }
  return mergeResults(results, env.RECOGNITION_MIN_CONFIDENCE);
}

export async function processScan(scanId) {
  const { rows } = await query('SELECT * FROM hieroglyphic_scans WHERE id = $1', [scanId]);
  const scan = rows[0];
  if (!scan) return;
  try {
    const original = await storage.download('private', scan.original_image_path);
    const prep = await preprocess(original);
    const known = (await query(`SELECT gardiner_code, transliteration FROM symbol_dictionary WHERE review_status <> 'rejected'`)).rows;

    const provider = getProvider();
    const result = await analyzeAll(provider, prep, known);

    const processed = await crop(prep, result.regionBbox);
    const processedPath = scan.original_image_path.replace(/\.[a-z0-9]+$/i, '') + '-processed.jpg';
    await storage.upload('private', processedPath, processed, 'image/jpeg');

    const warning = result.qualityWarning || prep.warning || null;

    await tx(async (c) => {
      await c.query('DELETE FROM detected_symbols WHERE scan_id = $1', [scan.id]);
      for (const [i, s] of result.symbols.entries()) {
        const dict = s.gardinerCode
          ? (await c.query('SELECT id FROM symbol_dictionary WHERE gardiner_code = $1', [s.gardinerCode])).rows[0] : null;
        await c.query(
          `INSERT INTO detected_symbols (scan_id, symbol_id, reading_order, confidence, is_uncertain, raw_code, raw_transliteration, raw_meaning)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [scan.id, dict?.id ?? null, i + 1, s.confidence, s.uncertain, s.gardinerCode, s.transliteration, s.meaning]);
      }
      await c.query(
        `INSERT INTO translations (scan_id, reading_direction, transliteration, translation_en, translation_ar, context_en, context_ar,
                                   overall_confidence, provider, is_prototype, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,'pending_review')
         ON CONFLICT (scan_id) DO UPDATE SET reading_direction=EXCLUDED.reading_direction, transliteration=EXCLUDED.transliteration,
           translation_en=EXCLUDED.translation_en, translation_ar=EXCLUDED.translation_ar, context_en=EXCLUDED.context_en,
           context_ar=EXCLUDED.context_ar, overall_confidence=EXCLUDED.overall_confidence, provider=EXCLUDED.provider, status='pending_review'`,
        [scan.id, result.direction, result.transliteration, result.translationEn, result.translationAr, result.contextEn, result.contextAr,
         result.overallConfidence, provider.name]);
      const t = (await c.query('SELECT id FROM translations WHERE scan_id = $1', [scan.id])).rows[0];
      await c.query('DELETE FROM translation_sources WHERE translation_id = $1', [t.id]);
      for (const r of REFERENCES) {
        await c.query('INSERT INTO translation_sources (translation_id, title, author, url, citation) VALUES ($1,$2,$3,$4,$5)',
          [t.id, r.title, r.author, r.url, r.citation]);
      }
      await c.query(
        `UPDATE hieroglyphic_scans SET status='needs_review', processed_image_path=$2, region_bbox=$3, quality_warning=$4, error_message=NULL WHERE id=$1`,
        [scan.id, processedPath, result.regionBbox, warning]);
    });

    emitToUser(scan.user_id, 'scan:updated', { id: scan.id, status: 'needs_review' });
    emitToStaff('review:new', { scanId: scan.id });
  } catch (e) {
    console.error('scan processing failed', scan.id, e.message);
    await query(`UPDATE hieroglyphic_scans SET status='failed', error_message=$2 WHERE id=$1`, [scan.id, e.message.slice(0, 300)]);
    emitToUser(scan.user_id, 'scan:updated', { id: scan.id, status: 'failed' });
  }
}

// Atomically claims one queued scan (safe with several workers).
export async function claimNext() {
  const { rows } = await query(
    `UPDATE hieroglyphic_scans SET status='processing'
     WHERE id = (SELECT id FROM hieroglyphic_scans WHERE status='queued' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1)
     RETURNING id, user_id`);
  if (rows[0]) emitToUser(rows[0].user_id, 'scan:updated', { id: rows[0].id, status: 'processing' });
  return rows[0] ?? null;
}
