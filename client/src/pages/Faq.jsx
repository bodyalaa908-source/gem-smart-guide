import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import FaqList from '../components/FaqList';
import { Async } from '../components/StateBlock';

export default function Faq() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const cats = useFetch('/categories', { type: 'faq', limit: 100 });
  const list = useFetch('/faqs', { q: q.trim() || undefined, category: cat || undefined, limit: 100 });
  return (
    <div className="container-x max-w-4xl py-12">
      <h1 className="text-4xl">{t('faq.title')}</h1>
      <input className="input mt-6" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('faq.search')} aria-label={t('common.search')} />
      <div className="mt-4 flex flex-wrap gap-2">
        {[{ slug: '', name: t('common.all') }, ...(cats.data?.data.map((c) => ({ slug: c.slug, name: pick(c, 'name', l) })) ?? [])].map((c) => (
          <button key={c.slug} onClick={() => setCat(c.slug)} className={`rounded-full px-4 py-1.5 text-sm transition ${cat === c.slug ? 'bg-navy text-gold' : 'bg-white ring-1 ring-navy/10 hover:ring-gold'}`}>{c.name}</button>
        ))}
      </div>
      <div className="mt-6"><Async state={list} empty={t('faq.none')}>{(d) => <FaqList items={d.data} />}</Async></div>
    </div>
  );
}
