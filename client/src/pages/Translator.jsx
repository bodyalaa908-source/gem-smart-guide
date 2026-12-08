import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ImageCropper from '../components/ImageCropper';

const MAX = 8 * 1024 * 1024;

export default function Translator() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const nav = useNavigate();
  const [src, setSrc] = useState(null);       // chosen file
  const [out, setOut] = useState(null);       // cropped / rotated file to upload
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const pick = useRef(null), cam = useRef(null);

  const choose = (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    // Phone photos are often > 8 MB or HEIC: the cropper below re-encodes them as a ~1 MB JPEG, so the real limits
    // are checked on that output (see analyze()). Only obvious non-images are refused here.
    if (f.type && !f.type.startsWith('image/')) return setErr(t('translator.badType'));
    setErr(''); setSrc(f); setOut(null);
  };

  const analyze = async () => {
    if (!out) return setErr(t('translator.notReady'));
    if (out.size > MAX) return setErr(t('translator.tooBig'));
    setBusy(true); setErr(''); setPct(0);
    try {
      const fd = new FormData(); fd.append('file', out);
      const r = await api.post('/hieroglyphics/scans', fd, { onUploadProgress: (p) => setPct(Math.round((p.loaded / (p.total || out.size)) * 100)) });
      nav(`/translator/scans/${r.data.id}`);
    } catch (e) { setErr(errorMessage(e)); setBusy(false); }
  };

  return (
    <div className="container-x max-w-4xl py-12">
      <h1 className="text-4xl">{t('translator.title')}</h1>
      <p className="mt-2 text-lg text-navy/60">{t('translator.subtitle')}</p>
      <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t('translator.prototype')}</p>

      {!user && <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-5"><span>{t('translator.loginNeeded')}</span><div className="flex gap-2"><Link to="/login" state={{ from: '/translator' }} className="btn-gold">{t('nav.login')}</Link><Link to="/register" state={{ from: '/translator' }} className="btn-outline">{t('nav.register')}</Link></div></div>}

      <div className="card mt-6 p-6">
        {!src ? (
          <div className="rounded-xl border-2 border-dashed border-gold/60 p-10 text-center">
            <div className="flex flex-wrap justify-center gap-3">
              <button className="btn-gold" onClick={() => pick.current.click()}>{t('translator.upload')}</button>
              <button className="btn-outline" onClick={() => cam.current.click()}>{t('translator.camera')}</button>
            </div>
            <p className="mt-4 text-sm text-navy/60">{t('translator.formats')}</p>
          </div>
        ) : (
          <>
            <h2 className="mb-3 text-lg">{t('translator.preview')}</h2>
            <ImageCropper file={src} onChange={setOut} onError={() => { setErr(t('translator.unreadable')); setSrc(null); setOut(null); }} />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button className="btn-gold" disabled={busy || !user || !out} onClick={analyze}>{busy ? t('translator.analyzing') : t('translator.analyze')}</button>
              <button className="btn-outline" disabled={busy} onClick={() => { setSrc(null); setOut(null); }}>{t('common.cancel')}</button>
              {busy && <div className="h-2 w-40 overflow-hidden rounded bg-navy/10" role="progressbar" aria-valuenow={pct}><div className="h-full bg-gold transition-all" style={{ width: `${pct}%` }} /></div>}
            </div>
          </>
        )}
        <input ref={pick} type="file" accept="image/*" hidden onChange={choose} />
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={choose} />
        {err && <div className="mt-4 rounded bg-red-50 p-3 text-sm text-red-800" role="alert">{err}</div>}
      </div>

      <section className="mt-10">
        <h2 className="text-2xl">{t('translator.how')}</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">{[1, 2, 3, 4].map((n) => <li key={n} className="card flex gap-3 p-4 text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold font-semibold text-navy">{n}</span>{t(`translator.step${n}`)}</li>)}</ol>
        <Link to="/translator/history" className="mt-6 inline-block text-gold-dark hover:underline">{t('nav.history')} →</Link>
      </section>
    </div>
  );
}
