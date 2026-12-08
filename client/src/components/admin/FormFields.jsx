import { useTranslation } from 'react-i18next';
import { useFetch } from '../../lib/useFetch';
import { useState } from 'react';
import { pick } from '../../lib/i18nHelpers';
import { rules, validateAll } from '../../lib/validators';

// Builds the validation schema for an admin form from its field definitions (required, number range, slug format).
export const fieldSchema = (fields) => Object.fromEntries(fields.filter((f) => f.type !== 'checkbox').map((f) => [f.name, [
  ...(f.required ? [rules.required()] : []),
  ...(f.type === 'number' || f.numeric ? [rules.number(), ...(f.min != null ? [rules.min(f.min)] : []), ...(f.max != null ? [rules.max(f.max)] : [])] : []),
  ...(f.name === 'slug' ? [rules.slug()] : []),
]]));
export const validateFields = (fields, values) => validateAll(fieldSchema(fields), values);

export const labelOf = (t, f) => (f.label ? t(f.label) : t(`fields.${f.name}`, { defaultValue: f.name }));

function Select({ f, value, onChange, error }) {
  const { t, i18n } = useTranslation();
  const remote = useFetch(f.optionsFrom?.url, f.optionsFrom?.params, !!f.optionsFrom);
  const opts = f.options || remote.data?.data?.map((r) => ({ value: r[f.optionsFrom.valueKey || 'id'], label: f.optionsFrom.label ? f.optionsFrom.label(r, i18n.language) : pick(r, 'name', i18n.language) })) || [];
  return (
    <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}>
      {!f.required && <option value="">{t('common.select')}</option>}
      {f.required && value === '' && <option value="">{t('common.select')}</option>}
      {opts.map((o) => <option key={o.value} value={o.value}>{o.labelKey ? t(o.labelKey) : o.label}</option>)}
    </select>
  );
}

export function FormFields({ fields, values, setValues, errors = {}, editing, showAll = false }) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState({});
  const local = validateFields(fields, values); // recomputed on every keystroke
  const set = (n) => (v) => setValues((s) => ({ ...s, [n]: v }));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map((f) => {
        const lerr = (touched[f.name] || showAll) && local[f.name] ? t(local[f.name].key, local[f.name].params) : '';
        const err = errors[f.name]?.[0] || lerr;
        const blur = () => setTouched((s) => ({ ...s, [f.name]: true }));
        const wide = f.type === 'textarea' || f.wide;
        const disabled = editing && f.lockOnEdit;
        return (
          <label key={f.name} className={`block text-sm ${wide ? 'md:col-span-2' : ''} ${f.type === 'checkbox' ? 'flex items-center gap-2 self-end pb-2' : ''}`}>
            {f.type === 'checkbox' ? (
              <><input type="checkbox" className="h-4 w-4 accent-[#D7B56D]" checked={!!values[f.name]} onChange={(e) => set(f.name)(e.target.checked)} /><span>{labelOf(t, f)}</span></>
            ) : (
              <>
                <span className="mb-1 block text-navy/70">{labelOf(t, f)}{f.required && ' *'}</span>
                {f.type === 'textarea' ? <textarea rows={f.rows || 4} className="input" required={f.required} aria-invalid={!!err} onBlur={blur} value={values[f.name] ?? ''} onChange={(e) => set(f.name)(e.target.value)} dir={f.name.endsWith('_ar') ? 'rtl' : undefined} />
                  : f.type === 'select' ? <Select f={f} value={values[f.name]} onChange={set(f.name)} error={err} />
                  : <input className="input" type={f.type === 'number' ? 'number' : 'text'} step={f.step} min={f.min} max={f.max} required={f.required} disabled={disabled} aria-invalid={!!err} onBlur={blur}
                      value={values[f.name] ?? ''} onChange={(e) => set(f.name)(e.target.value)} dir={f.name.endsWith('_ar') ? 'rtl' : undefined} />}
              </>
            )}
            {err && <span role="alert" className="mt-1 block text-xs text-red-700">{err}</span>}
          </label>
        );
      })}
    </div>
  );
}

export const initialValues = (fields, row) => Object.fromEntries(fields.map((f) => [f.name, row ? (row[f.name] ?? (f.type === 'checkbox' ? false : '')) : (f.default ?? (f.type === 'checkbox' ? false : ''))]));

// Converts form strings to the types the API validates.
export function buildPayload(fields, values) {
  const out = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === 'checkbox') out[f.name] = !!v;
    else if (f.type === 'number' || f.numeric) out[f.name] = v === '' || v == null ? (f.required ? undefined : null) : Number(v);
    else if (typeof v === 'string') { const s = v.trim(); out[f.name] = s === '' ? (f.required ? '' : null) : s; }
    else out[f.name] = v ?? null;
  }
  return out;
}
