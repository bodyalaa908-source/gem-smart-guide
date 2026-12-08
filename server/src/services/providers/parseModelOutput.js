import { z } from 'zod';
import { normalizeGardiner } from '../../utils/gardiner.js';

// Model output is untrusted and imperfect: be lenient about *shape* (null / string numbers / over-long text)
// so one sloppy field never throws away a whole reading, but strict about *meaning* (confidence rules below).
const num01 = z.preprocess((v) => {
  if (v === null || v === undefined || v === '') return 0;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
}, z.number());
const text = (max) => z.preprocess((v) => (v == null ? null : String(v).slice(0, max)), z.string().nullable()).nullish();

const sym = z.object({
  gardiner_code: z.preprocess((v) => (v == null ? null : String(v)), z.string().nullable()).nullish(),
  transliteration: text(40),
  meaning: text(200),
  confidence: num01,
});
const out = z.object({
  inscription_found: z.preprocess((v) => v === true || v === 'true', z.boolean()),
  region: z.object({ x: z.coerce.number(), y: z.coerce.number(), w: z.coerce.number(), h: z.coerce.number() }).nullish().catch(null),
  reading_direction: z.enum(['ltr', 'rtl', 'vertical', 'unknown']).catch('unknown').default('unknown'),
  symbols: z.array(sym).max(200).catch([]).default([]),
  transliteration: text(2000),
  translation_en: text(3000),
  translation_ar: text(3000),
  context_en: text(3000),
  context_ar: text(3000),
  overall_confidence: num01,
  quality_warning: text(300),
});

const empty = (warning) => ({
  available: true, regionBbox: null, direction: 'unknown', symbols: [], transliteration: null,
  translationEn: null, translationAr: null, contextEn: null, contextAr: null,
  overallConfidence: 0, qualityWarning: warning,
});

// Pulls the first balanced {...} object out of the text (handles ```json fences and chatter around the JSON).
function extractJson(raw) {
  const s = String(raw).replace(/```(?:json)?/gi, '');
  const start = s.indexOf('{');
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return s.slice(start, i + 1);
  }
  return null;
}

// Turns raw model text into a safe, normalised result. Pure function (unit-tested).
// Rule: below the confidence threshold, NO transliteration or translation is kept.
export function parseModelOutput(rawText, minConfidence = 0.6) {
  let data;
  try {
    const json = extractJson(rawText);
    if (!json) throw new Error('no json');
    data = out.parse(JSON.parse(json));
  } catch {
    return empty('model_output_unreadable');
  }
  const symbols = data.symbols.map((s) => {
    const gardinerCode = normalizeGardiner(s.gardiner_code) ?? (s.gardiner_code?.trim() || null);
    return {
      gardinerCode,
      transliteration: s.transliteration ?? null,
      meaning: s.meaning ?? null,
      confidence: s.confidence,
      uncertain: s.confidence < minConfidence || !gardinerCode,
    };
  });
  const mean = symbols.length ? symbols.reduce((a, s) => a + s.confidence, 0) / symbols.length : 0;
  const overall = data.inscription_found && symbols.length ? Math.min(data.overall_confidence, mean) : 0;
  const trusted = overall >= minConfidence;

  const r = data.region;
  const regionBbox = r && r.w > 0.02 && r.h > 0.02 && r.x >= 0 && r.y >= 0 && r.x + r.w <= 1.001 && r.y + r.h <= 1.001 ? r : null;

  return {
    available: true,
    regionBbox,
    direction: data.reading_direction,
    symbols,
    transliteration: trusted ? data.transliteration ?? null : null,
    translationEn: trusted ? data.translation_en ?? null : null,
    translationAr: trusted ? data.translation_ar ?? null : null,
    contextEn: trusted ? data.context_en ?? null : null,
    contextAr: trusted ? data.context_ar ?? null : null,
    overallConfidence: overall,
    qualityWarning: !data.inscription_found ? 'no_inscription_found' : data.quality_warning ?? (trusted ? null : 'low_confidence'),
  };
}
