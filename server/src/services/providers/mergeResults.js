// Combines the results of several image bands (top to bottom) into one result. Pure function (unit-tested).
// Honesty rules are preserved: text is kept only if EVERY band that contained signs was trusted.
const join = (arr) => { const v = arr.filter(Boolean); return v.length ? v.join('\n') : null; };

export function mergeResults(results, minConfidence = 0.6) {
  const live = results.filter((r) => r.symbols.length > 0);
  if (results.length === 1) return results[0];
  if (!live.length) return results.find((r) => r.qualityWarning) ?? results[0];
  const overall = live.reduce((a, r) => a + r.overallConfidence, 0) / live.length;
  const allTrusted = live.every((r) => r.overallConfidence >= minConfidence);
  const warnings = [...new Set(results.map((r) => r.qualityWarning).filter((w) => w && w !== 'no_inscription_found'))];
  return {
    available: true,
    regionBbox: null,
    direction: live.map((r) => r.direction).find((d) => d !== 'unknown') ?? 'unknown',
    symbols: live.flatMap((r) => r.symbols),
    transliteration: allTrusted ? join(live.map((r) => r.transliteration)) : null,
    translationEn: allTrusted ? join(live.map((r) => r.translationEn)) : null,
    translationAr: allTrusted ? join(live.map((r) => r.translationAr)) : null,
    contextEn: join(live.map((r) => r.contextEn)),
    contextAr: join(live.map((r) => r.contextAr)),
    overallConfidence: overall,
    qualityWarning: allTrusted ? (warnings[0] ?? null) : 'low_confidence',
  };
}
