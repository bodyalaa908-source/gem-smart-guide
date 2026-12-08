import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';

export default function SearchBar({ initial = '', large = false, placeholder }) {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const [q, setQ] = useState(initial);
  const [sugg, setSugg] = useState([]);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => setQ(initial), [initial]);
  useEffect(() => {
    if (q.trim().length < 2) { setSugg([]); return undefined; }
    const id = setTimeout(() => {
      api.get('/search/suggest', { params: { q: q.trim(), lang: i18n.language } }).then((r) => setSugg(r.data.suggestions)).catch(() => setSugg([]));
    }, 200);
    return () => clearTimeout(id);
  }, [q, i18n.language]);
  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (text) => { const v = text.trim(); if (!v) return; setOpen(false); nav(`/search?q=${encodeURIComponent(v)}`); };

  return (
    <div ref={box} className="relative w-full">
      <form onSubmit={(e) => { e.preventDefault(); go(q); }} role="search">
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          placeholder={placeholder || t('search.placeholder')} aria-label={t('common.search')}
          className={`input ${large ? 'py-4 ps-5 pe-28 text-base shadow-lg' : ''}`} />
        {large && <button className="btn-gold absolute end-2 top-1/2 -translate-y-1/2">{t('common.search')}</button>}
      </form>
      {open && sugg.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg bg-white text-start shadow-xl ring-1 ring-navy/10">
          {sugg.map((s) => (
            <li key={s.kind + s.text}><button type="button" onClick={() => go(s.text)} className="block w-full px-4 py-2.5 text-start text-sm text-navy hover:bg-gold/10">{s.text}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
