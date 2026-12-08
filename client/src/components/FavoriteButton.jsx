import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';

const Heart = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.5 3 5 6.4 5c2 0 3.6 1.1 5.6 3.2C14 6.1 15.6 5 17.6 5 21 5 22.8 8.5 21.5 11.8 19.5 16.4 12 21 12 21z" />
  </svg>
);

export default function FavoriteButton({ exhibitId, className = '' }) {
  const { t } = useTranslation();
  const { user } = useAuth() || {};
  const { has, toggle } = useFavorites();
  const loc = useLocation();
  const base = `inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-navy shadow ring-1 ring-navy/10 transition hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${className}`;
  if (!user) return <Link to="/login" state={{ from: loc.pathname + loc.search }} className={base} aria-label={t('favorites.loginToSave')} title={t('favorites.loginToSave')}><Heart filled={false} /></Link>;
  const on = has(exhibitId);
  return (
    <button type="button" onClick={() => toggle(exhibitId)} aria-pressed={on} aria-label={on ? t('favorites.remove') : t('favorites.add')} title={on ? t('favorites.remove') : t('favorites.add')}
      className={`${base} ${on ? 'text-red-600' : ''}`}><Heart filled={on} /></button>
  );
}
