import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/useFetch';
import SearchBar from '../components/SearchBar';
import { Async } from '../components/StateBlock';

const CATS = ['exhibits', 'faqs', 'facilities', 'info', 'locations'];
const LS = 'gem_search_history';
const readHist = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };

export default function Search() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '', category = sp.get('category') || '';
  const [hist, setHist] = useState(readHist);
  const results = useFetch('/search', { q, lang: i18n.language, category: category || undefined }, q.trim().length > 0);
  const popular = useFetch('/search/popular');
  const serverHist = useFetch('/search/history', undefined, !!user);

  useEffect(() => {
    if (!q.trim()) return;
    const next = [q, ...readHist().filter((x) => x !== q)].slice(0, 8);
    localStorage.setItem(LS, JSON.stringify(next)); setHist(next);
  }, [q]);

  const go = (text) => setSp({ q: text });
  const clearHistory = async () => { localStorage.removeItem(LS); setHist([]); if (user) { await api.delete('/search/history').catch(() => {}); serverHist.reload(); } };
  const shownHist = user ? (serverHist.data?.history.map((h) => h.query) ?? hist) : hist;

  return (
    <div className="container-x py-12">
      <h1 className="mb-6 text-4xl">{t('search.title')}</h1>
      <div className="max-w-2xl"><SearchBar initial={q} large /></div>

      {q.trim() && (
        <div className="mt-6 flex flex-wrap gap-2">
          {[['', t('common.all')], ...CATS.map((c) => [c, t(`search.cat.${c}`)])].map(([c, label]) => (
            <button key={c} onClick={() => setSp(c ? { q, category: c } : { q })}
              className={`rounded-full px-4 py-1.5 text-sm transition ${category === c ? 'bg-navy text-gold' : 'bg-white text-navy ring-1 ring-navy/10 hover:ring-gold'}`}>{label}</button>
          ))}
        </div>
      )}

      {!q.trim() ? (
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-xl">{t('search.history')}</h2>{shownHist.length > 0 && <button onClick={clearHistory} className="text-sm text-gold-dark hover:underline">{t('search.clear')}</button>}</div>
            {shownHist.length ? <div className="flex flex-wrap gap-2">{shownHist.map((h) => <button key={h} onClick={() => go(h)} className="rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-navy/10 hover:ring-gold">{h}</button>)}</div> : <p className="text-sm text-navy/60">{t('search.start')}</p>}
          </div>
          <div>
            <h2 className="mb-3 text-xl">{t('search.popular')}</h2>
            <div className="flex flex-wrap gap-2">{popular.data?.popular.map((p) => <button key={p.query} onClick={() => go(p.query)} className="rounded-full bg-gold/20 px-3 py-1.5 text-sm text-navy hover:bg-gold/40">{p.query}</button>)}</div>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <h2 className="mb-4 text-xl">{t('search.results', { q })}</h2>
          <Async state={results}>{(d) => d.results.length === 0
            ? <div className="rounded-lg border border-dashed border-navy/20 p-10 text-center text-navy/60">{t('search.noResults')}</div>
            : <ul className="space-y-3">{d.results.map((r) => (
              <li key={`${r.type}-${r.id}`}><Link to={r.url} className="card block p-5 hover:-translate-y-0.5 hover:shadow-md">
                <span className="badge bg-navy/10 text-navy">{t(`search.type.${r.type}`)}</span>
                <h3 className="mt-2 text-lg">{r.title}</h3>{r.snippet && <p className="mt-1 text-sm text-navy/60">{r.snippet}</p>}
              </Link></li>))}</ul>}</Async>
        </div>
      )}
    </div>
  );
}
