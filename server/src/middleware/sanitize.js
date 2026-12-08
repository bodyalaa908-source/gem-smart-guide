// Defence in depth against stored XSS. React already escapes text when rendering, but the API is public and other clients
// (admin exports, emails, a future mobile app) may not, so HTML tags are removed from every string at the door.
// Passwords are never touched (they are hashed, never rendered).
const SCRIPTLIKE = /<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const TAG = /<\/?[a-z!][^>]*>/gi;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

export const stripHtml = (s) => s.replace(SCRIPTLIKE, '').replace(TAG, '').replace(CONTROL, '');

export function deepClean(v, key = '') {
  if (typeof v === 'string') return /pass/i.test(key) ? v : stripHtml(v);
  if (Array.isArray(v)) return v.map((x) => deepClean(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepClean(x, k)]));
  return v;
}

export const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') req.body = deepClean(req.body);
  next();
};
