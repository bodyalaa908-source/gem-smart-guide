import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { validateAll } from './validators';

// Real-time validation: errors are recomputed on every keystroke, but a field only shows its message once the user has
// left it (blur) or tried to submit, so people are not shouted at while typing their first character.
export function useValidation(schema, values) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState({});
  const errors = useMemo(() => validateAll(schema, values), [schema, values]);
  const touch = useCallback((name) => setTouched((s) => (s[name] ? s : { ...s, [name]: true })), []);
  const touchAll = useCallback(() => setTouched(Object.fromEntries(Object.keys(schema).map((k) => [k, true]))), [schema]);
  const message = (name) => (touched[name] && errors[name] ? t(errors[name].key, errors[name].params) : '');
  // spread on an <input>: onBlur marks it touched, aria-* wire the message to the control for screen readers
  const props = (name) => ({
    onBlur: () => touch(name),
    'aria-invalid': !!message(name),
    'aria-describedby': message(name) ? `${name}-error` : undefined,
  });
  return { errors, valid: Object.keys(errors).length === 0, message, props, touch, touchAll };
}
