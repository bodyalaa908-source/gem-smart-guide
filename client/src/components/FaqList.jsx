import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { pick } from '../lib/i18nHelpers';
import { VerifyBadge } from './StateBlock';

export default function FaqList({ items }) {
  const { i18n } = useTranslation();
  const l = i18n.language;
  const [params] = useSearchParams();
  const [open, setOpen] = useState(() => Number(params.get('open')) || null);
  useEffect(() => { const o = Number(params.get('open')); if (o) setOpen(o); }, [params]);
  return (
    <div className="divide-y divide-navy/10 overflow-hidden rounded-xl bg-white ring-1 ring-navy/5">
      {items.map((f) => (
        <div key={f.id}>
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-medium text-navy hover:bg-gold/5" aria-expanded={open === f.id}
            onClick={() => setOpen(open === f.id ? null : f.id)}>
            <span>{pick(f, 'question', l)}</span><span className="text-gold-dark">{open === f.id ? '−' : '+'}</span>
          </button>
          {open === f.id && (
            <div className="animate-fadeUp px-5 pb-5 text-navy/80">
              <p className="whitespace-pre-line">{pick(f, 'answer', l)}</p>
              {f.needs_verification && <div className="mt-3"><VerifyBadge /></div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
