import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../../api/client';
import { useFetch } from '../../lib/useFetch';
import { fmtDate } from '../../lib/i18nHelpers';
import { Async } from '../../components/StateBlock';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['new', 'read', 'replied', 'archived'];

export default function Messages() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const state = useFetch('/admin/messages', { page, limit: 10, status: status || undefined });
  const setSt = async (id, s) => { try { await api.patch(`/admin/messages/${id}`, { status: s }); state.reload(); } catch (e) { toast(errorMessage(e), 'error'); } };
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl text-white">{t('admin.messages')}</h1>
        <select className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">{t('admin.messageStatus')}: {t('common.all')}</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <Async state={state} empty={t('common.empty')}>{(d) => (
        <>
          <div className="space-y-3">{d.data.map((m) => (
            <article key={m.id} className="rounded-xl bg-white p-5 text-ink">
              <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg">{m.subject}</h2>
                <select className="input w-auto py-1" value={m.status} onChange={(e) => setSt(m.id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
              <div className="text-xs text-navy/60">{m.name} · <a className="text-gold-dark" href={`mailto:${m.email}`}>{m.email}</a> · {fmtDate(m.created_at, i18n.language)}</div>
              <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
            </article>))}</div>
          <div className="[&_span]:text-white/70 [&_button]:text-gold"><Pagination meta={d.meta} onPage={setPage} /></div>
        </>)}</Async>
    </div>
  );
}
