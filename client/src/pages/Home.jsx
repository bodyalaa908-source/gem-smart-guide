import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import SearchBar from '../components/SearchBar';
import ExhibitCard from '../components/ExhibitCard';
import { Async, Empty } from '../components/StateBlock';
import FaqList from '../components/FaqList';

export default function Home() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const featured = useFetch('/exhibits', { featured: 1, limit: 3 });
  const popular = useFetch('/exhibits', { sort: 'popular', limit: 4 });
  const info = useFetch('/visitor-info', { limit: 6 });
  const faqs = useFetch('/faqs', { limit: 5, lang: l });

  return (
    <div>
      {/* Hero: drop a licensed photo of the museum at client/public/hero.jpg to use it as the background */}
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 -z-10 bg-[url('/hero.jpg')] bg-cover bg-center opacity-40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/40 via-navy/70 to-navy" />
        <div className="container-x flex min-h-[85vh] flex-col items-center justify-center py-20 text-center">
          <h1 className="max-w-3xl animate-fadeUp font-serif text-4xl font-bold leading-tight text-white md:text-6xl">{t('home.heroTitle')}</h1>
          <p className="mt-6 max-w-2xl animate-fadeUp text-lg text-white/80">{t('home.heroSub')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/exhibits" className="btn-gold px-7 py-3">{t('home.explore')}</Link>
            <Link to="/services" className="btn border border-white/40 px-7 py-3 text-white hover:border-gold hover:text-gold">{t('home.guide')}</Link>
          </div>
          <div className="mt-10 w-full max-w-2xl text-start"><SearchBar large placeholder={t('home.searchPlaceholder')} /></div>
        </div>
      </section>

      <section className="container-x pt-20">
        <div className="mb-8 flex items-end justify-between"><h2 className="text-3xl">{t('home.featured')}</h2><Link to="/exhibits?sort=newest" className="text-sm text-gold-dark hover:underline">{t('common.seeAll')}</Link></div>
        <Async state={featured} empty={t('home.noFeatured')}>{(d) => <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{d.data.map((e) => <ExhibitCard key={e.id} ex={e} />)}</div>}</Async>
      </section>

      <section className="container-x pt-20">
        <h2 className="mb-8 text-3xl">{t('home.popular')}</h2>
        <Async state={popular} empty={t('home.noFeatured')}>{(d) => <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{d.data.map((e) => <ExhibitCard key={e.id} ex={e} />)}</div>}</Async>
      </section>

      <section className="container-x pt-20">
        <h2 className="text-3xl">{t('home.quick')}</h2>
        <p className="mb-8 mt-2 text-navy/60">{t('home.quickSub')}</p>
        <Async state={info}>{(d) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.data.filter((i) => !i.info_key.startsWith('about_') && i.info_key !== 'contact_info').map((i) => (
              <Link key={i.id} to={`/services#${i.info_key}`} className="card p-6 hover:-translate-y-1 hover:shadow-lg"><h3 className="text-lg">{pick(i, 'title', l)}</h3></Link>
            ))}
          </div>)}</Async>
      </section>

      <section className="mt-20 bg-navy text-white">
        <div className="container-x grid items-center gap-8 py-16 md:grid-cols-2">
          <div>
            <h2 className="text-3xl text-gold">{t('home.promoTitle')}</h2>
            <p className="mt-4 text-white/80">{t('home.promoText')}</p>
            <Link to="/translator" className="btn-gold mt-6">{t('home.promoCta')}</Link>
          </div>
          <ol className="space-y-3 text-sm text-white/80">
            {[1, 2, 3, 4].map((n) => <li key={n} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold font-semibold text-navy">{n}</span>{t(`translator.step${n}`)}</li>)}
          </ol>
        </div>
      </section>

      <section className="container-x pt-20">
        <h2 className="text-3xl">{t('home.highlightsTitle')}</h2>
        <p className="mt-4 max-w-3xl text-lg text-navy/70">{t('home.highlightsText')}</p>
        <Link to="/about" className="mt-4 inline-block text-gold-dark hover:underline">{t('nav.about')} →</Link>
      </section>

      <section className="container-x pt-20">
        <div className="mb-6 flex items-end justify-between"><h2 className="text-3xl">{t('home.faqTitle')}</h2><Link to="/faq" className="text-sm text-gold-dark hover:underline">{t('common.seeAll')}</Link></div>
        <Async state={faqs} empty={t('faq.none')}>{(d) => <FaqList items={d.data} />}</Async>
      </section>
    </div>
  );
}
