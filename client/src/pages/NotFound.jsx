import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return <div className="container-x py-24 text-center"><h1 className="text-6xl text-gold">404</h1><p className="mt-4 text-navy/70">{t('exhibits.notFound')}</p><Link to="/" className="btn-gold mt-6">{t('nav.home')}</Link></div>;
}
