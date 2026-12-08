// Picks name_en / name_ar style fields based on the active language, with English fallback.
export const pick = (obj, key, lang) => (obj ? obj[`${key}_${lang}`] || obj[`${key}_en`] || '' : '');
export const fmtDate = (d, lang) => (d ? new Date(d).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const pct = (n) => `${Math.round((n ?? 0) * 100)}%`;
