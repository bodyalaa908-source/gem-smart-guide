import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../../api/client';
import { useFetch } from '../../lib/useFetch';
import { useToast } from '../../context/ToastContext';
import { prepareImage } from '../../lib/imagePrep';

// Images, audio guides (per language) and QR code for one exhibit.
export default function ExhibitMedia({ exhibit }) {
  const { t } = useTranslation();
  const toast = useToast();
  const detail = useFetch(`/exhibits/${exhibit.id}`);
  const [qr, setQr] = useState({ info: null, img: null });
  const [alt, setAlt] = useState({ alt_en: '', alt_ar: '' });
  const [busy, setBusy] = useState(false);

  const loadQr = async () => {
    try {
      const info = (await api.get(`/qr/exhibit/${exhibit.id}`)).data;
      const blob = (await api.get(`/qr/exhibit/${exhibit.id}/image`, { responseType: 'blob' })).data;
      setQr({ info, img: URL.createObjectURL(blob) });
    } catch { setQr({ info: null, img: null }); }
  };
  useEffect(() => { loadQr(); /* eslint-disable-next-line */ }, [exhibit.id]);

  const run = async (fn) => { setBusy(true); try { await fn(); detail.reload(); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); } };
  // Photos are shrunk to a ~1 MB JPEG in the browser first (phone photos are often 8-15 MB or HEIC), then uploaded one by one.
  const [progress, setProgress] = useState('');
  const upImage = (e) => {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
    run(async () => {
      let done = 0;
      for (const [i, f] of files.entries()) {
        setProgress(`${i + 1}/${files.length}`);
        let prepared;
        try { prepared = await prepareImage(f); } catch { toast(`${f.name}: ${t('admin.imageUnreadable')}`, 'error'); continue; }
        const fd = new FormData(); fd.append('file', prepared);
        if (alt.alt_en) fd.append('alt_en', alt.alt_en); if (alt.alt_ar) fd.append('alt_ar', alt.alt_ar);
        try { await api.post(`/exhibits/${exhibit.id}/images`, fd); done++; }
        catch (err) { toast(`${f.name}: ${errorMessage(err)}`, 'error'); }
      }
      setProgress('');
      if (done) { setAlt({ alt_en: '', alt_ar: '' }); toast(t('admin.imagesUploaded', { count: done }), 'success'); }
    });
  };
  const upAudio = (lang) => (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    run(async () => { const fd = new FormData(); fd.append('file', f); fd.append('lang', lang); await api.post(`/audio/exhibit/${exhibit.id}`, fd); }); };

  const d = detail.data;
  return (
    <div className="space-y-8">
      <section>
        <h3 className="mb-3 text-lg">{t('admin.images')}</h3>
        <div className="flex flex-wrap gap-3">
          {d?.images.map((im) => (
            <div key={im.id} className="w-32 text-xs">
              <img src={im.url} alt={im.alt_en || ""} className="h-24 w-32 rounded bg-navy/10 object-cover" onError={(e) => { e.currentTarget.style.opacity = .3; e.currentTarget.title = t('admin.imageBroken'); }} />
              <div className="mt-1 flex items-center justify-between">
                {im.is_primary ? <span className="badge bg-gold/30 text-navy">{t('admin.primary')}</span> : <button className="text-gold-dark hover:underline" onClick={() => run(() => api.patch(`/exhibits/${exhibit.id}/images/${im.id}/primary`))}>{t('admin.makePrimary')}</button>}
                <button className="text-red-700 hover:underline" onClick={() => run(() => api.delete(`/exhibits/${exhibit.id}/images/${im.id}`))}>{t('common.delete')}</button>
              </div>
            </div>))}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <input className="input" placeholder="Alt (EN)" value={alt.alt_en} onChange={(e) => setAlt({ ...alt, alt_en: e.target.value })} />
          <input className="input" dir="rtl" placeholder="Alt (AR)" value={alt.alt_ar} onChange={(e) => setAlt({ ...alt, alt_ar: e.target.value })} />
          <label className={`btn-outline cursor-pointer ${busy ? 'opacity-50' : ''}`}>{busy && progress ? `${t('common.upload')}… ${progress}` : t('common.upload')}<input type="file" hidden multiple accept="image/*" onChange={upImage} disabled={busy} /></label>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-lg">{t('admin.audioGuides')}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {['en', 'ar'].map((lang) => {
            const a = d?.audio.find((x) => x.lang === lang);
            return (
              <div key={lang} className="rounded-lg bg-navy/5 p-3 text-sm">
                <div className="mb-2 font-medium">{lang === 'ar' ? 'العربية' : 'English'}</div>
                {a && <audio controls src={a.url} className="mb-2 w-full" />}
                <div className="flex items-center gap-3">
                  <label className="btn-outline cursor-pointer">{t('common.upload')}<input type="file" hidden accept="audio/*" onChange={upAudio(lang)} disabled={busy} /></label>
                  {a && <button className="text-red-700 hover:underline" onClick={() => run(() => api.delete(`/audio/${a.id}`))}>{t('common.delete')}</button>}
                </div>
              </div>);
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-lg">{t('admin.qr')}</h3>
        {qr.img ? (
          <div className="flex flex-wrap items-center gap-5">
            <img src={qr.img} alt="QR" className="h-36 w-36 rounded bg-white p-1 ring-1 ring-navy/10" />
            <div className="space-y-2 text-sm">
              <div className="break-all text-navy/70">{qr.info.url}</div><div>{t('admin.qrScans', { count: qr.info.scan_count })}</div>
              <div className="flex gap-3"><a className="btn-outline" href={qr.img} download={`qr-${exhibit.slug}.png`}>{t('common.download')}</a>
                <button className="btn-outline" disabled={busy} onClick={() => run(async () => { await api.post(`/qr/exhibit/${exhibit.id}`); await loadQr(); })}>{t('admin.qrRegenerate')}</button></div>
              <div className="text-xs text-amber-800">{t('admin.qrNote')}</div>
            </div>
          </div>
        ) : <button className="btn-gold" disabled={busy} onClick={() => run(async () => { await api.post(`/qr/exhibit/${exhibit.id}`); await loadQr(); })}>{t('admin.qrCreate')}</button>}
      </section>
    </div>
  );
}
