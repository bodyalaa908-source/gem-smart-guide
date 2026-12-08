// Small, framework-free validators used for real-time form validation. Each rule returns null (ok) or
// { key, params } where key is an i18n key under "validation.*". The server still validates everything again.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const blank = (v) => v == null || String(v).trim() === '';

export const rules = {
  required: () => (v) => (blank(v) ? { key: 'validation.required' } : null),
  email: () => (v) => (blank(v) || EMAIL.test(String(v).trim()) ? null : { key: 'validation.email' }),
  minLength: (n) => (v) => (blank(v) || String(v).trim().length >= n ? null : { key: 'validation.minLength', params: { n } }),
  maxLength: (n) => (v) => (blank(v) || String(v).length <= n ? null : { key: 'validation.maxLength', params: { n } }),
  number: () => (v) => (blank(v) || Number.isFinite(Number(v)) ? null : { key: 'validation.number' }),
  min: (n) => (v) => (blank(v) || !Number.isFinite(Number(v)) || Number(v) >= n ? null : { key: 'validation.min', params: { n } }),
  max: (n) => (v) => (blank(v) || !Number.isFinite(Number(v)) || Number(v) <= n ? null : { key: 'validation.max', params: { n } }),
  slug: () => (v) => (blank(v) || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(v)) ? null : { key: 'validation.slug' }),
};

// First failing rule wins.
export const validateValue = (list = [], value) => {
  for (const r of list) { const e = r(value); if (e) return e; }
  return null;
};

// schema: { fieldName: [rule, rule, ...] }  ->  { fieldName: { key, params } } (only failing fields)
export const validateAll = (schema, values) => {
  const out = {};
  for (const [name, list] of Object.entries(schema)) {
    const e = validateValue(list, values[name]);
    if (e) out[name] = e;
  }
  return out;
};
