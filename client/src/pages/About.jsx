import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import { Async, VerifyBadge } from '../components/StateBlock';
import { Link } from 'react-router-dom';

export default function About() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const info = useFetch('/visitor-info', { limit: 100 });
  return (
    <div className="container-x max-w-4xl py-12">
      <h1 className="text-4xl">{t('about.title')}</h1>
      <p className="mt-4 text-lg text-navy/80">{t('about.intro')}</p>
      <Async state={info}>{(d) => ['about_history', 'about_architecture'].map((k) => d.data.find((i) => i.info_key === k)).filter(Boolean).map((i) => (
        <section key={i.id} className="card mt-8 p-6">
          <div className="flex items-center justify-between gap-2"><h2 className="text-2xl">{pick(i, 'title', l)}</h2><VerifyBadge show={i.needs_verification} /></div>
          <p className="mt-3 whitespace-pre-line text-navy/80">{pick(i, 'content', l)}</p>
        </section>))}</Async>
      <section className="mt-8"><h2 className="text-2xl">{t('about.frequent')}</h2>
        <div className="mt-4 flex flex-wrap gap-3"><Link className="btn-outline" to="/services#tickets">{t('nav.services')}</Link><Link className="btn-outline" to="/faq">{t('nav.faq')}</Link><Link className="btn-outline" to="/contact">{t('nav.contact')}</Link></div></section>
    </div>
  );
}
