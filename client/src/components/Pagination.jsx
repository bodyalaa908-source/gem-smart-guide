import { useTranslation } from 'react-i18next';

export default function Pagination({ meta, onPage }) {
  const { t } = useTranslation();
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="pagination">
      <button className="btn-outline" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>{t('common.prev')}</button>
      <span className="text-sm text-navy/70">{t('common.page', { page: meta.page, total: meta.totalPages })}</span>
      <button className="btn-outline" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}>{t('common.next')}</button>
    </nav>
  );
}
