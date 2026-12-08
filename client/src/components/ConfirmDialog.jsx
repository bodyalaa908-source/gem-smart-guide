import { useTranslation } from 'react-i18next';

export default function ConfirmDialog({ open, text, onConfirm, onCancel, danger = true }) {
  const { t } = useTranslation();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true">
      <div className="card w-full max-w-sm p-6">
        <p className="text-navy">{text || t('common.confirm')}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-outline" onClick={onCancel}>{t('common.cancel')}</button>
          <button className={danger ? 'btn-danger' : 'btn-navy'} onClick={onConfirm}>{t('common.yes')}</button>
        </div>
      </div>
    </div>
  );
}
