import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { fmtDate } from '../lib/i18nHelpers';
import { Async } from '../components/StateBlock';
import Pagination from '../components/Pagination';

export default function History() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState(false);
  const state = useFetch('/hieroglyphics/scans', { page, limit: 12, saved: saved ? 1 : undefined });
  return (
    <div className="container-x py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{t('history.title')}</h1>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(e) => { setSaved(e.target.checked); setPage(1); }} className="accent-[#D7B56D]" />{t('history.savedOnly')}</label>
          <Link to="/translator" className="btn-gold">{t('history.newScan')}</Link>
        </div>
      </div>
      <div className="mt-8"><Async state={state} empty={t('history.empty')}>{(d) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{d.data.map((s) => (
            <Link key={s.id} to={`/translator/scans/${s.id}`} className="card overflow-hidden hover:-translate-y-1 hover:shadow-lg">
              <div className="aspect-[4/3] bg-navy">{s.thumbnail_url && <img src={s.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
              <div className="space-y-1 p-4 text-sm">
                <div className="flex items-center justify-between"><span className="badge bg-navy/10 text-navy">{t(`result.stage.${s.status}`)}</span>{s.is_saved && <span className="text-gold-dark">★</span>}</div>
                <div className="text-navy/60">{fmtDate(s.created_at, i18n.language)}</div>
              </div>
            </Link>))}</div>
          <Pagination meta={d.meta} onPage={setPage} />
        </>)}</Async></div>
    </div>
  );
}
