import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFetch } from '../lib/useFetch';
import { useFavorites } from '../context/FavoritesContext';
import ExhibitCard from '../components/ExhibitCard';
import Pagination from '../components/Pagination';
import { Async } from '../components/StateBlock';

export default function Favorites() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const { count } = useFavorites(); // reload the list when a heart is toggled elsewhere
  const list = useFetch('/favorites', { page, limit: 9, c: count });
  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">{t('favorites.title')}</h1>
      <p className="mt-2 text-navy/60">{t('favorites.subtitle')}</p>
      <div className="mt-8">
        <Async state={list} empty={t('favorites.empty')}>{(d) => (
          <>
            {d.data.length === 0 ? <div className="card p-8 text-center"><p className="text-navy/70">{t('favorites.empty')}</p><Link to="/exhibits" className="btn-gold mt-4">{t('favorites.browse')}</Link></div> : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{d.data.map((e) => <ExhibitCard key={e.id} ex={e} />)}</div>
                <Pagination meta={d.meta} onPage={setPage} />
              </>)}
          </>)}</Async>
      </div>
    </div>
  );
}
