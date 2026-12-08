import { GLYPHS } from './gardiner_glyphs.generated.js';

// "g1", " G 1 ", "AA1", "aa1", "d 36" -> "G1", "G1", "Aa1", "Aa1", "D36". Returns null when it is not a Gardiner code.
export function normalizeGardiner(code) {
  if (code == null) return null;
  const m = String(code).replace(/[\s\-_.]/g, '').match(/^([A-Za-z]{1,2})(\d{1,3})([A-Za-z]?)$/);
  if (!m) return null;
  const [, letters, digits, suffix] = m;
  const L = letters.length === 2 ? letters[0].toUpperCase() + letters[1].toLowerCase() : letters.toUpperCase();
  return `${L}${Number(digits)}${suffix.toLowerCase()}`;
}

// The Unicode character for a Gardiner code (e.g. "G1" -> 𓄿), or null if Unicode has no such sign.
export const glyphOf = (code) => GLYPHS[normalizeGardiner(code)] ?? null;
