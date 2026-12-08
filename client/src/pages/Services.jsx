import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import { Async, VerifyBadge } from '../components/StateBlock';

export default function Services() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const { hash } = useLocation();
  const info = useFetch('/visitor-info', { limit: 100 });
  const fac = useFetch('/facilities', { limit: 100 });
  useEffect(() => { if (hash && info.data) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); }, [hash, info.data, fac.data]);

  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">{t('services.title')}</h1>
      <p className="mt-2 text-navy/60">{t('services.subtitle')}</p>
      <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t('services.official')}</p>

      <div className="mt-8 space-y-4">
        <Async state={info} empty={t('services.none')}>{(d) => d.data.filter((i) => !i.info_key.startsWith('about_') && i.info_key !== 'contact_info').map((i) => (
          <section key={i.id} id={i.info_key} className="card scroll-mt-24 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl">{pick(i, 'title', l)}</h2><VerifyBadge show={i.needs_verification} /></div>
            <p className="mt-3 whitespace-pre-line text-navy/80">{pick(i, 'content', l)}</p>
          </section>))}</Async>
      </div>

      <h2 className="mb-4 mt-14 text-3xl">{t('services.facilities')}</h2>
      <Async state={fac} empty={t('services.none')}>{(d) => (
        <div className="grid gap-4 md:grid-cols-2">{d.data.map((f) => (
          <section key={f.id} id={f.slug} className="card scroll-mt-24 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl">{pick(f, 'name', l)}</h3><VerifyBadge show={f.needs_verification} /></div>
            <p className="mt-2 text-navy/70">{pick(f, 'description', l)}</p>
          </section>))}</div>)}</Async>
    </div>
  );
}
