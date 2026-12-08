import { normalizeQuery } from '../src/utils/text.js';
import { sniffImage, sniffAudio } from '../src/utils/sniff.js';
import { parseModelOutput } from '../src/services/providers/parseModelOutput.js';
import { unavailableProvider } from '../src/services/providers/unavailable.js';
import { meta } from '../src/utils/pagination.js';

describe('text normalisation (Arabic + English)', () => {
  test('strips diacritics, unifies alef/ya and spacing', () => {
    expect(normalizeQuery('  أَهْرَامَات   الجيزة ')).toBe('اهرامات الجيزه'.replace('ه ', 'ه ').replace('الجيزه', 'الجيزة'));
    expect(normalizeQuery('  Tutankhamun   MASK ')).toBe('tutankhamun mask');
  });
});

describe('file content sniffing (upload validation)', () => {
  test('accepts real PNG/JPEG/WebP signatures', () => {
    expect(sniffImage(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')).mime).toBe('image/png');
    expect(sniffImage(Buffer.from('ffd8ffe000104a46494600010100', 'hex')).mime).toBe('image/jpeg');
    expect(sniffImage(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')])).mime).toBe('image/webp');
  });
  test('rejects text or scripts renamed as images/audio', () => {
    expect(sniffImage(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(sniffAudio(Buffer.from('MZ not audio at all, definitely'))).toBeNull();
  });
});

describe('hieroglyph model output handling (never invent a translation)', () => {
  const good = (over = {}) => JSON.stringify({
    inscription_found: true, reading_direction: 'rtl', overall_confidence: 0.9,
    symbols: [{ gardiner_code: 'G1', transliteration: 'ꜣ', meaning: null, confidence: 0.9 }, { gardiner_code: 'N35', transliteration: 'n', confidence: 0.85 }],
    transliteration: 'ꜣn', translation_en: 'sample', translation_ar: 'عينة', ...over });

  test('keeps text only when confidence passes the threshold', () => {
    const r = parseModelOutput(good(), 0.6);
    expect(r.translationEn).toBe('sample');
    expect(r.symbols.every((s) => !s.uncertain)).toBe(true);
  });
  test('low confidence drops transliteration and translation but keeps flagged symbols', () => {
    const r = parseModelOutput(good({ overall_confidence: 0.3 }), 0.6);
    expect(r.translationEn).toBeNull();
    expect(r.translationAr).toBeNull();
    expect(r.transliteration).toBeNull();
    expect(r.qualityWarning).toBe('low_confidence');
    expect(r.symbols).toHaveLength(2);
  });
  test('garbage / non-JSON model output is treated as unreadable, not as a result', () => {
    const r = parseModelOutput('Sure! This says: "the king lives forever"', 0.6);
    expect(r.translationEn).toBeNull();
    expect(r.qualityWarning).toBe('model_output_unreadable');
  });
  test('"no inscription found" never yields a translation', () => {
    const r = parseModelOutput(JSON.stringify({ inscription_found: false, overall_confidence: 0.95, symbols: [], translation_en: 'invented' }), 0.6);
    expect(r.translationEn).toBeNull();
    expect(r.qualityWarning).toBe('no_inscription_found');
  });
  test('the fallback provider reports unavailable and returns nothing', async () => {
    const r = await unavailableProvider.analyze();
    expect(r.available).toBe(false);
    expect(r.symbols).toEqual([]);
    expect(r.translationEn).toBeNull();
  });
});

describe('pagination meta', () => {
  test('computes totalPages', () => expect(meta(2, 12, 25)).toEqual({ page: 2, limit: 12, total: 25, totalPages: 3 }));
});

describe('Gardiner codes and glyphs', () => {
  test('normalises messy model output', async () => {
    const { normalizeGardiner, glyphOf } = await import('../src/utils/gardiner.js');
    expect(normalizeGardiner(' g 1 ')).toBe('G1');
    expect(normalizeGardiner('AA1')).toBe('Aa1');
    expect(normalizeGardiner('d036')).toBe('D36');
    expect(normalizeGardiner('hello')).toBeNull();
    expect(glyphOf('G1')).toBe('\u{1313F}');
    expect(glyphOf('Aa1')).toBe('\u{1340D}');
    expect(glyphOf('Q99')).toBeNull();
  });
});

describe('parseModelOutput leniency', () => {
  test('survives code fences, null confidences and over-long fields without discarding the reading', () => {
    const txt = '```json\n' + JSON.stringify({
      inscription_found: true, reading_direction: 'weird',
      symbols: [{ gardiner_code: 'g1', confidence: 0.9, meaning: 'x'.repeat(500) }, { gardiner_code: 'M17', confidence: '0.8' }],
      overall_confidence: 0.9, transliteration: 'ꜣ j', translation_en: 'ok',
    }) + '\n```\nHope that helps';
    const r = parseModelOutput(txt, 0.6);
    expect(r.qualityWarning).toBeNull();
    expect(r.direction).toBe('unknown');
    expect(r.symbols.map((s) => s.gardinerCode)).toEqual(['G1', 'M17']);
    expect(r.symbols[0].meaning.length).toBe(200);
    expect(r.translationEn).toBe('ok');
  });
});

describe('mergeResults (banded analysis)', () => {
  const band = (codes, conf, tr) => ({ available: true, regionBbox: null, direction: 'rtl', transliteration: tr, translationEn: null, translationAr: null,
    contextEn: null, contextAr: null, overallConfidence: conf, qualityWarning: null,
    symbols: codes.map((c) => ({ gardinerCode: c, transliteration: null, meaning: null, confidence: conf, uncertain: false })) });
  test('concatenates symbols top to bottom and averages confidence', async () => {
    const { mergeResults } = await import('../src/services/providers/mergeResults.js');
    const r = mergeResults([band(['G1'], 0.9, 'a'), band(['N35', 'X1'], 0.7, 'b')], 0.6);
    expect(r.symbols.map((s) => s.gardinerCode)).toEqual(['G1', 'N35', 'X1']);
    expect(r.overallConfidence).toBeCloseTo(0.8);
    expect(r.transliteration).toBe('a\nb');
  });
  test('one untrusted band withholds all text', async () => {
    const { mergeResults } = await import('../src/services/providers/mergeResults.js');
    const r = mergeResults([band(['G1'], 0.9, 'a'), band(['N35'], 0.3, 'b')], 0.6);
    expect(r.transliteration).toBeNull();
    expect(r.qualityWarning).toBe('low_confidence');
  });
});

describe('sanitizer', () => {
  test('strips tags and script bodies, keeps plain text, Arabic and passwords', async () => {
    const { stripHtml, deepClean } = await import('../src/middleware/sanitize.js');
    expect(stripHtml('a<script>evil()</script>b')).toBe('ab');
    expect(stripHtml('<b>bold</b> text')).toBe('bold text');
    expect(stripHtml('5 < 7 and 9 > 3')).toBe('5 < 7 and 9 > 3');
    expect(stripHtml('جعران <i>ذهبي</i>')).toBe('جعران ذهبي');
    expect(deepClean({ password: '<x>', nested: { t: '<u>y</u>' }, list: ['<p>z</p>'] })).toEqual({ password: '<x>', nested: { t: 'y' }, list: ['z'] });
  });
});
