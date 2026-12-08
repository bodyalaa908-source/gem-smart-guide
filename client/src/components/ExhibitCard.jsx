import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { pick } from '../lib/i18nHelpers';
import FavoriteButton from './FavoriteButton';

export default function ExhibitCard({ ex }) {
  const { i18n, t } = useTranslation();
  const l = i18n.language;
  return (
    <div className="relative">
      <Link to={`/exhibits/${ex.slug}`} className="card group block overflow-hidden hover:-translate-y-1 hover:shadow-xl">
        <div className="aspect-[4/3] overflow-hidden bg-navy-700">
          {ex.image_url
            ? <img src={ex.image_url} alt={pick(ex, 'name', l)} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            : <div className="flex h-full items-center justify-center text-sm text-gold/70">{t('exhibits.noImage')}</div>}
        </div>
        <div className="p-5">
          {ex.category_en && <div className="text-xs uppercase tracking-wide text-gold-dark">{pick(ex, 'category', l)}</div>}
          <h3 className="mt-1 text-lg font-semibold">{pick(ex, 'name', l)}</h3>
          {ex.period_en && <div className="mt-1 text-sm text-navy/60">{pick(ex, 'period', l)}</div>}
        </div>
      </Link>
      <FavoriteButton exhibitId={ex.id} className="absolute end-3 top-3" />
    </div>
  );
}
