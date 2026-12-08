import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import { Async, VerifyBadge } from '../components/StateBlock';
import AudioPlayer from '../components/AudioPlayer';
import ExhibitCard from '../components/ExhibitCard';
import FavoriteButton from '../components/FavoriteButton';

export default function ExhibitDetail() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const state = useFetch(`/exhibits/${slug}`);
  const [img, setImg] = useState(0);
  useEffect(() => setImg(0), [slug]);

  return (
    <div className="container-x py-12">
      <Link to="/exhibits" className="text-sm text-gold-dark hover:underline">← {t('nav.exhibits')}</Link>
      <Async state={state.error ? { ...state, error: state.error.includes('not found') ? t('exhibits.notFound') : state.error } : state}>{(e) => {
        const audio = e.audio.find((a) => a.lang === l) || e.audio[0];
        return (
          <div className="mt-6 grid gap-10 lg:grid-cols-2">
            <div>
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-navy-700">
                {e.images[img] ? <img src={e.images[img].url} alt={pick(e.images[img], 'alt', l) || pick(e, 'name', l)} className="h-full w-full object-cover" />
                  : <div className="flex h-full items-center justify-center text-gold/70">{t('exhibits.noImage')}</div>}
              </div>
              {e.images.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto" aria-label={t('exhibits.images')}>
                  {e.images.map((im, i) => <button key={im.id} onClick={() => setImg(i)} className={`h-16 w-20 shrink-0 overflow-hidden rounded ring-2 ${i === img ? 'ring-gold' : 'ring-transparent'}`}><img src={im.url} alt="" className="h-full w-full object-cover" /></button>)}
                </div>
              )}
              {e.images[img]?.credit && <p className="mt-2 text-xs text-navy/50">{e.images[img].credit}</p>}
            </div>
            <div>
              {e.category_en && <div className="text-xs uppercase tracking-wide text-gold-dark">{pick(e, 'category', l)}</div>}
              <div className="mt-1 flex items-start justify-between gap-4"><h1 className="text-4xl">{pick(e, 'name', l)}</h1><FavoriteButton exhibitId={e.id} className="shrink-0" /></div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-navy/60">
                {e.period_en && <span>{pick(e, 'period', l)}</span>}<span>· {t('exhibits.views', { count: e.view_count })}</span>
                {e.needs_verification && <VerifyBadge />}
              </div>
              <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-navy/80">{pick(e, 'description', l)}</p>
              {pick(e, 'significance', l) && <div className="mt-6"><h2 className="text-xl">{t('exhibits.significance')}</h2><p className="mt-2 whitespace-pre-line text-navy/80">{pick(e, 'significance', l)}</p></div>}
              <div className="mt-6">
                <h2 className="text-xl">{t('exhibits.location')}</h2>
                {e.location_slug
                  ? <Link className="mt-2 inline-block text-gold-dark hover:underline" to={`/guide?location=${e.location_slug}`}>{pick(e, 'location_name', l)}</Link>
                  : <p className="mt-2 text-sm text-navy/60">{t('exhibits.locationUnverified')}</p>}
              </div>
              <div className="mt-8">
                <h2 className="mb-3 text-xl">{t('exhibits.listen')}</h2>
                {audio ? (
                  <>
                    <AudioPlayer src={audio.url} title={`${t('audio.narration')} · ${audio.lang === 'ar' ? 'العربية' : 'English'}`} autoPlay={new URLSearchParams(window.location.search).get('audio') === '1'} />
                    {audio.lang !== l && <p className="mt-2 text-xs text-navy/60">{t('exhibits.audioFallback', { lang: audio.lang === 'ar' ? 'العربية' : 'English' })}</p>}
                    {audio.transcript && <details className="mt-3 text-sm"><summary className="cursor-pointer text-navy/70">Transcript</summary><p className="mt-2 whitespace-pre-line text-navy/80">{audio.transcript}</p></details>}
                  </>
                ) : <p className="text-sm text-navy/60">{t('exhibits.noAudio')}</p>}
              </div>
            </div>
            {e.related.length > 0 && (
              <div className="lg:col-span-2">
                <h2 className="mb-6 text-2xl">{t('exhibits.related')}</h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{e.related.map((r) => <ExhibitCard key={r.id} ex={r} />)}</div>
              </div>
            )}
          </div>
        );
      }}</Async>
    </div>
  );
}
