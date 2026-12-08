import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../api/client';
import { useFetch } from '../lib/useFetch';
import { pick, pct, fmtDate } from '../lib/i18nHelpers';
import { Async } from '../components/StateBlock';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';

const STAGES = ['queued', 'processing', 'needs_review', 'completed'];

function Bar({ value }) {
  const c = value >= 0.8 ? 'bg-emerald-500' : value >= 0.6 ? 'bg-gold' : 'bg-red-500';
  return <div className="flex items-center gap-2"><div className="h-2 w-20 overflow-hidden rounded bg-navy/10"><div className={`h-full ${c}`} style={{ width: pct(value) }} /></div><span className="text-xs tabular-nums">{pct(value)}</span></div>;
}

export default function ScanResult({ asReview = false }) {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const nav = useNavigate();
  const toast = useToast();
  const state = useFetch(`/hieroglyphics/scans/${id}`);
  const [confirm, setConfirm] = useState(false);

  const status = state.data?.status;
  // Live updates arrive over WebSocket; polling is only a fallback while the job is running.
  useEffect(() => {
    const onScan = (e) => e.detail.id === id && state.reload();
    window.addEventListener('gem:scan', onScan);
    const poll = ['queued', 'processing'].includes(status) ? setInterval(state.reload, 4000) : null;
    return () => { window.removeEventListener('gem:scan', onScan); if (poll) clearInterval(poll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, status]);

  const toggleSave = async (s) => { try { await api.patch(`/hieroglyphics/scans/${id}/save`, { saved: !s.is_saved }); state.reload(); toast(t('common.saved'), 'success'); } catch (e) { toast(errorMessage(e), 'error'); } };
  const remove = async () => { try { await api.delete(`/hieroglyphics/scans/${id}`); toast(t('result.deleted'), 'success'); nav('/translator/history'); } catch (e) { toast(errorMessage(e), 'error'); } };

  return (
    <div className="container-x max-w-5xl py-12">
      <Link to={asReview ? '/admin/reviews' : '/translator/history'} className="text-sm text-gold-dark hover:underline">← {asReview ? t('admin.reviews') : t('nav.history')}</Link>
      <h1 className="mt-2 text-4xl">{t('result.title')}</h1>
      <Async state={state.loading && state.data ? { ...state, loading: false } : state}>{(s) => {
        const tr = s.translation;
        const active = ['queued', 'processing'].includes(s.status);
        const idx = STAGES.indexOf(s.status);
        const warn = s.quality_warning && t(`result.warn.${s.quality_warning}`, { defaultValue: s.quality_warning });
        const isOwner = !asReview;
        return (
          <div className="mt-6 space-y-8">
            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-lg">{t('result.progress')}</h2><button className="text-sm text-gold-dark hover:underline" onClick={state.reload}>{t('result.refresh')}</button></div>
              {s.status === 'failed' ? <p className="text-red-700">{t('result.stage.failed')}{s.error_message ? `: ${s.error_message}` : ''}</p> : (
                <>
                  <div className="flex gap-2" role="progressbar" aria-valuenow={idx + 1} aria-valuemax={4}>{STAGES.map((st, i) => <div key={st} className={`h-2 flex-1 rounded ${i <= idx ? 'bg-gold' : 'bg-navy/10'} ${active && i === idx ? 'animate-pulse' : ''}`} />)}</div>
                  <p className="mt-2 text-sm text-navy/70">{t(`result.stage.${s.status}`)}</p>
                </>)}
            </div>

            {warn && <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900" role="alert">⚠ {warn}</div>}

            <div className="grid gap-6 md:grid-cols-2">
              <figure><figcaption className="mb-2 text-sm font-medium">{t('result.original')}</figcaption>{s.original_url && <img src={s.original_url} alt={t('result.original')} className="w-full rounded-lg bg-navy object-contain" />}</figure>
              <figure><figcaption className="mb-2 text-sm font-medium">{t('result.region')}</figcaption>{s.processed_url ? <img src={s.processed_url} alt={t('result.region')} className="w-full rounded-lg bg-navy object-contain" /> : <div className="flex h-full min-h-40 items-center justify-center rounded-lg bg-navy/5 text-sm text-navy/50">—</div>}</figure>
            </div>

            {!active && (
              <>
                <section>
                  <h2 className="mb-3 text-2xl">{t('result.symbols')}</h2>
                  {s.symbols.some((y) => y.glyph) && <p className="hiero mb-3 flex flex-wrap gap-2 rounded-xl bg-white p-4 text-4xl ring-1 ring-navy/5" dir={s.translation?.reading_direction === 'rtl' ? 'rtl' : 'ltr'} aria-hidden="true">{s.symbols.map((y) => <span key={y.reading_order} title={y.gardiner_code || y.raw_code || ''} className={y.is_uncertain ? 'opacity-40' : ''}>{y.glyph || '□'}</span>)}</p>}
                  {s.symbols.length === 0 ? <p className="text-navy/60">{t('result.noSymbols')}</p> : (
                    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-navy/5"><table className="w-full text-start text-sm">
                      <thead className="bg-navy text-white"><tr>{['#', t('result.code'), t('result.sign'), t('result.meaning'), t('result.confidence'), ''].map((h, i) => <th key={i} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
                      <tbody>{s.symbols.map((y) => (
                        <tr key={y.reading_order} className={`border-t border-navy/5 ${y.is_uncertain ? 'bg-amber-50/60' : ''}`}>
                          <td className="px-3 py-2">{y.reading_order}</td>
                          <td className="px-3 py-2 font-semibold tracking-wide" dir="ltr">{y.gardiner_code || y.raw_code || '—'}</td>
                          <td className="px-3 py-2"><span className="hiero me-3 text-4xl align-middle text-navy" aria-label={y.gardiner_code || y.raw_code || ''}>{y.glyph || ''}</span><span className="translit">{y.transliteration || y.raw_transliteration || (y.glyph ? '' : '—')}</span></td>
                          <td className="px-3 py-2">{(l === 'ar' ? (y.meaning_ar || y.description_ar) : (y.meaning_en || y.description_en)) || pick(y, 'meaning', l) || y.raw_meaning || '—'}<div className="text-xs text-navy/50">{y.gardiner_code ? t('result.inDictionary') : t('result.notInDictionary')}</div></td>
                          <td className="px-3 py-2"><Bar value={Number(y.confidence)} /></td>
                          <td className="px-3 py-2">{y.is_uncertain && <span className="badge bg-amber-100 text-amber-800">{t('result.uncertain')}</span>}</td>
                        </tr>))}</tbody></table></div>)}
                </section>

                {tr && (
                  <section className="card space-y-5 p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`badge ${tr.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : tr.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
                        {tr.status === 'approved' ? t('result.approved') : tr.status === 'rejected' ? t('result.rejected') : t('result.pendingReview')}</span>
                      <span className="text-sm text-navy/60">{t('result.confidence')}:</span><Bar value={Number(tr.overall_confidence ?? 0)} />
                      {tr.reading_direction && <span className="text-sm text-navy/60">{t('result.direction')}: {t(`result.direction_.${tr.reading_direction}`)}</span>}
                    </div>

                    {tr.provider === 'unavailable' && tr.status !== 'approved' && <p className="rounded bg-navy/5 p-3 text-sm">{t('result.unavailable')}</p>}
                    {tr.status === 'rejected' && <p className="rounded bg-red-50 p-3 text-sm text-red-800">{t('result.rejectedNote')}</p>}
                    {tr.status !== 'approved' && tr.status !== 'rejected' && (tr.translation_en || tr.translation_ar) && <p className="rounded bg-amber-50 p-3 text-sm text-amber-900">{t('result.unverified')}</p>}

                    {tr.transliteration && <div><h3 className="text-lg">{t('result.transliteration')}</h3><p className="translit mt-1 text-navy/80" dir="ltr">{tr.transliteration}</p></div>}
                    {tr.status !== 'rejected' && (
                      (tr.translation_en || tr.translation_ar) ? (
                        <div className="grid gap-5 md:grid-cols-2">
                          <div><h3 className="text-lg">{t('result.translationEn')}</h3><p className="mt-1 whitespace-pre-line" dir="ltr">{tr.translation_en || '—'}</p></div>
                          <div><h3 className="text-lg">{t('result.translationAr')}</h3><p className="mt-1 whitespace-pre-line" dir="rtl">{tr.translation_ar || '—'}</p></div>
                        </div>
                      ) : tr.provider !== 'unavailable' && <p className="text-navy/60">{t('result.noTranslation')}</p>)}
                    {pick(tr, 'context', l) && tr.status !== 'rejected' && <div><h3 className="text-lg">{t('result.context')}</h3><p className="mt-1 whitespace-pre-line text-navy/80">{pick(tr, 'context', l)}</p></div>}
                    {s.reviews.length > 0 && <div><h3 className="text-lg">{t('result.review')}</h3><ul className="mt-2 space-y-1 text-sm text-navy/70">{s.reviews.map((r, i) => <li key={i}>{r.reviewer} · {t(`admin.${r.decision === 'approved' ? 'approve' : r.decision === 'rejected' ? 'reject' : 'correct'}`)} · {fmtDate(r.created_at, l)}{r.notes ? ` — ${r.notes}` : ''}</li>)}</ul></div>}
                  </section>
                )}

                {s.sources.length > 0 && (
                  <section><h2 className="text-2xl">{t('result.references')}</h2><p className="mt-1 text-sm text-navy/60">{t('result.refNote')}</p>
                    <ul className="mt-3 space-y-2 text-sm">{s.sources.map((r, i) => <li key={i} className="card p-3"><div className="font-medium">{r.url ? <a className="text-gold-dark hover:underline" href={r.url} target="_blank" rel="noreferrer noopener">{r.title}</a> : r.title}{r.author && <span className="font-normal text-navy/60"> · {r.author}</span>}</div>{r.citation && <div className="text-navy/60">{r.citation}</div>}</li>)}</ul></section>
                )}

                {isOwner && (
                  <div className="flex flex-wrap gap-3">
                    <button className="btn-gold" onClick={() => toggleSave(s)}>{s.is_saved ? t('result.unsave') : t('result.saveScan')}</button>
                    <button className="btn-outline text-red-700" onClick={() => setConfirm(true)}>{t('result.deleteScan')}</button>
                    <Link to="/translator" className="btn-outline">{t('history.newScan')}</Link>
                  </div>)}
              </>
            )}
            <ConfirmDialog open={confirm} text={t('admin.deleteConfirm')} onCancel={() => setConfirm(false)} onConfirm={remove} />
          </div>
        );
      }}</Async>
    </div>
  );
}
