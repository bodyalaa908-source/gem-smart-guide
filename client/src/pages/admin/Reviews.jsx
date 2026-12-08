import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errorMessage, fieldErrors } from '../../api/client';
import { useFetch } from '../../lib/useFetch';
import { fmtDate, pct } from '../../lib/i18nHelpers';
import { Async } from '../../components/StateBlock';
import Pagination from '../../components/Pagination';
import ScanResult from '../ScanResult';
import { useToast } from '../../context/ToastContext';

export function ReviewQueue() {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState('pending_review');
  const [page, setPage] = useState(1);
  const state = useFetch('/translations/review-queue', { status, page, limit: 12 });
  useEffect(() => { const f = () => state.reload(); window.addEventListener('gem:review', f); return () => window.removeEventListener('gem:review', f); /* eslint-disable-next-line */ }, []);
  return (
    <div>
      <h1 className="mb-6 text-3xl text-white">{t('admin.reviews')}</h1>
      <div className="mb-6 flex gap-2">{['pending_review', 'approved', 'rejected'].map((s) => (
        <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={`rounded-full px-4 py-1.5 text-sm ${status === s ? 'bg-gold text-navy' : 'bg-white/10 text-white/80'}`}>{s === 'pending_review' ? t('result.pendingReview') : s === 'approved' ? t('result.approved') : t('result.rejected')}</button>))}</div>
      <Async state={state} empty={t('admin.queueEmpty')}>{(d) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{d.data.map((r) => (
            <Link key={r.id} to={`/admin/reviews/${r.scan_id}`} className="overflow-hidden rounded-xl bg-navy-700 ring-1 ring-white/10 transition hover:ring-gold">
              <div className="aspect-[16/9] bg-black/30">{r.thumbnail_url && <img src={r.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
              <div className="space-y-1 p-4 text-sm"><div className="text-white/70">{t('admin.sentBy')}: {r.submitted_by || '—'}</div><div className="text-white/50">{fmtDate(r.created_at, i18n.language)}</div>
                <div className="flex justify-between"><span className="text-gold">{t('result.confidence')} {pct(r.overall_confidence)}</span><span className="text-white/50">{r.provider}</span></div></div>
            </Link>))}</div>
          <div className="[&_span]:text-white/70 [&_button]:text-gold"><Pagination meta={d.meta} onPage={setPage} /></div>
        </>)}</Async>
    </div>
  );
}

export function ReviewDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const scan = useFetch(`/hieroglyphics/scans/${id}`);
  const [f, setF] = useState({ decision: 'approved', notes: '', corrected_en: '', corrected_ar: '', corrected_transliteration: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const tr = scan.data?.translation;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    try {
      await api.post(`/translations/${tr.id}/review`, { decision: f.decision, notes: f.notes || null,
        corrected_en: f.corrected_en || null, corrected_ar: f.corrected_ar || null, corrected_transliteration: f.corrected_transliteration || null });
      toast(t('common.saved'), 'success'); nav('/admin/reviews');
    } catch (err) { setErrs(fieldErrors(err)); toast(errorMessage(err), 'error'); setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-warm text-ink"><ScanResult asReview /></div>
      {tr && tr.status === 'pending_review' && (
        <form onSubmit={submit} className="rounded-xl bg-navy-700 p-6 ring-1 ring-white/10">
          <h2 className="mb-4 text-xl text-gold">{t('admin.decision')}</h2>
          <div className="mb-4 flex flex-wrap gap-4 text-sm">{[['approved', 'admin.approve'], ['corrected', 'admin.correct'], ['rejected', 'admin.reject']].map(([v, k]) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" className="accent-[#D7B56D]" name="d" checked={f.decision === v} onChange={() => setF({ ...f, decision: v })} />{t(k)}</label>))}</div>
          {f.decision === 'corrected' && (
            <div className="mb-4 grid gap-3 md:grid-cols-2 text-ink">
              <textarea className="input" rows={4} placeholder={t('result.translationEn')} value={f.corrected_en} onChange={(e) => setF({ ...f, corrected_en: e.target.value })} />
              <textarea className="input" rows={4} dir="rtl" placeholder={t('result.translationAr')} value={f.corrected_ar} onChange={(e) => setF({ ...f, corrected_ar: e.target.value })} />
              <input className="input md:col-span-2" dir="ltr" placeholder={t('result.transliteration')} value={f.corrected_transliteration} onChange={(e) => setF({ ...f, corrected_transliteration: e.target.value })} />
            </div>)}
          <textarea className="input text-ink" rows={2} placeholder={t('admin.notes')} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          {Object.values(errs).flat().map((m, i) => <p key={i} className="mt-2 text-sm text-red-300">{m}</p>)}
          <button className="btn-gold mt-4" disabled={busy}>{busy ? t('common.loading') : t('admin.submitReview')}</button>
        </form>)}
    </div>
  );
}
