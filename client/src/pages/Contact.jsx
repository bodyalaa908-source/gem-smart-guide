import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorMessage, fieldErrors } from '../api/client';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import { VerifyBadge } from '../components/StateBlock';
import { rules } from '../lib/validators';
import { useValidation } from '../lib/useValidation';
import FieldError from '../components/FieldError';

const SCHEMA = { name: [rules.required(), rules.minLength(2), rules.maxLength(100)], email: [rules.required(), rules.email()], subject: [rules.required(), rules.minLength(3), rules.maxLength(150)], message: [rules.required(), rules.minLength(10), rules.maxLength(3000)] };

export default function Contact() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const info = useFetch('/visitor-info', { info_key: 'contact_info' });
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [st, setSt] = useState({ busy: false, ok: false, error: '', fields: {} });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const v = useValidation(SCHEMA, f);
  const submit = async (e) => {
    e.preventDefault();
    if (!v.valid) { v.touchAll(); return; }
    setSt({ busy: true, ok: false, error: '', fields: {} });
    try { await api.post('/contact', f); setSt({ busy: false, ok: true, error: '', fields: {} }); setF({ name: '', email: '', subject: '', message: '', website: '' }); }
    catch (err) { setSt({ busy: false, ok: false, error: errorMessage(err), fields: fieldErrors(err) }); }
  };
  const ci = info.data?.data?.[0];
  return (
    <div className="container-x grid max-w-5xl gap-10 py-12 md:grid-cols-[1fr_320px]">
      <div>
        <h1 className="text-4xl">{t('contact.title')}</h1>
        <p className="mt-2 text-navy/60">{t('contact.subtitle')}</p>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {[['name', 'text'], ['email', 'email'], ['subject', 'text']].map(([k, type]) => (
            <label key={k} className="block text-sm"><span className="mb-1 block text-navy/70">{t(`contact.${k}`)}</span>
              <input required type={type} className="input" value={f[k]} onChange={set(k)} {...v.props(k)} /><FieldError name={k} message={v.message(k)} />{st.fields[k] && <span className="text-xs text-red-700">{st.fields[k][0]}</span>}</label>
          ))}
          <label className="block text-sm"><span className="mb-1 block text-navy/70">{t('contact.message')}</span>
            <textarea required rows={6} className="input" value={f.message} onChange={set('message')} {...v.props('message')} /><FieldError name="message" message={v.message('message')} />{st.fields.message && <span className="text-xs text-red-700">{st.fields.message[0]}</span>}</label>
          <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" value={f.website} onChange={set('website')} />
          {st.error && <div className="rounded bg-red-50 p-3 text-sm text-red-800" role="alert">{st.error}</div>}
          {st.ok && <div className="rounded bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{t('contact.sent')}</div>}
          <button className="btn-gold" disabled={st.busy}>{st.busy ? t('common.loading') : t('contact.send')}</button>
        </form>
      </div>
      <aside className="card h-fit p-6">
        <div className="flex items-center justify-between gap-2"><h2 className="text-xl">{t('contact.info')}</h2><VerifyBadge show={ci?.needs_verification} /></div>
        <p className="mt-3 whitespace-pre-line text-sm text-navy/80">{ci ? pick(ci, 'content', l) : t('common.loading')}</p>
      </aside>
    </div>
  );
}
