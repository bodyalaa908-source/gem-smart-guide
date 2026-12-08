import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import ExhibitCard from '../components/ExhibitCard';
import Pagination from '../components/Pagination';
import { Async } from '../components/StateBlock';

export default function Exhibits() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '', category = sp.get('category') || '', sort = sp.get('sort') || 'newest', page = Number(sp.get('page')) || 1;
  const set = (patch) => { const n = new URLSearchParams(sp); Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n); };
  const cats = useFetch('/categories', { type: 'exhibit', limit: 100 });
  const list = useFetch('/exhibits', { q: q || undefined, category: category || undefined, sort: sort === 'name' && l === 'ar' ? 'name_ar' : sort, page, limit: 9 });

  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">{t('exhibits.title')}</h1>
      <p className="mt-2 text-navy/60">{t('exhibits.subtitle')}</p>
      <div className="mt-8 grid gap-3 md:grid-cols-[1fr_220px_200px]">
        <input className="input" defaultValue={q} placeholder={t('exhibits.search')} aria-label={t('common.search')}
          onKeyDown={(e) => e.key === 'Enter' && set({ q: e.target.value.trim() })} onBlur={(e) => e.target.value.trim() !== q && set({ q: e.target.value.trim() })} />
        <select className="input" value={category} onChange={(e) => set({ category: e.target.value })} aria-label={t('exhibits.category')}>
          <option value="">{t('common.all')} · {t('exhibits.category')}</option>
          {cats.data?.data.map((c) => <option key={c.id} value={c.slug}>{pick(c, 'name', l)}</option>)}
        </select>
        <select className="input" value={sort} onChange={(e) => set({ sort: e.target.value })} aria-label={t('common.sort')}>
          <option value="newest">{t('exhibits.sortNewest')}</option><option value="popular">{t('exhibits.sortPopular')}</option><option value="name">{t('exhibits.sortName')}</option>
        </select>
      </div>
      <div className="mt-8">
        <Async state={list} empty={t('search.noResults')}>{(d) => (
          <>
            <div className="mb-4 text-sm text-navy/60">{t('common.total', { count: d.meta.total })}</div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{d.data.map((e) => <ExhibitCard key={e.id} ex={e} />)}</div>
            <Pagination meta={d.meta} onPage={(p) => { set({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </>)}</Async>
      </div>
    </div>
  );
}
