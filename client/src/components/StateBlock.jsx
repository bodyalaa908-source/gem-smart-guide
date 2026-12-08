import { useTranslation } from 'react-i18next';

export function Loading({ label }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-navy/70" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      {label || t('common.loading')}
    </div>
  );
}
export function ErrorBlock({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto my-10 max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center text-red-800" role="alert">
      <p>{message || t('common.error')}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline mt-4">{t('common.retry')}</button>}
    </div>
  );
}
export function Empty({ message }) {
  const { t } = useTranslation();
  return <div className="my-10 rounded-lg border border-dashed border-navy/20 p-10 text-center text-navy/60">{message || t('common.empty')}</div>;
}
export function Async({ state, children, empty }) {
  if (state.loading) return <Loading />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={state.reload} />;
  if (empty && (!state.data || (Array.isArray(state.data?.data) && state.data.data.length === 0))) return <Empty message={empty} />;
  return children(state.data);
}
export function VerifyBadge({ show = true }) {
  const { t } = useTranslation();
  if (!show) return null;
  return <span className="badge bg-amber-100 text-amber-800" title={t('common.needsVerificationNote')}>{t('common.needsVerification')}</span>;
}
