import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../../api/client';
import { useFetch } from '../../lib/useFetch';
import { fmtDate } from '../../lib/i18nHelpers';
import { Async } from '../../components/StateBlock';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const ROLES = ['visitor', 'staff', 'super_admin'];

export default function Users() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user: me } = useAuth();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState(''); const [dq, setDq] = useState('');
  const [role, setRole] = useState('');
  useEffect(() => { const id = setTimeout(() => { setDq(q.trim()); setPage(1); }, 300); return () => clearTimeout(id); }, [q]);
  const state = useFetch('/users', { page, limit: 10, q: dq || undefined, role: role || undefined });
  const patch = async (id, body) => { try { await api.patch(`/users/${id}`, body); toast(t('common.saved'), 'success'); state.reload(); } catch (e) { toast(errorMessage(e), 'error'); } };
  return (
    <div>
      <h1 className="mb-6 text-3xl text-white">{t('admin.users')}</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">{t('admin.role')}: {t('common.all')}</option>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white text-ink">
        <Async state={state} empty={t('admin.noRows')}>{(d) => (
          <table className="w-full text-start text-sm">
            <thead className="bg-navy-700 text-gold"><tr>{[t('fields.full_name'), t('fields.email'), t('admin.role'), t('admin.active'), t('admin.lastLogin')].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>{d.data.map((u) => (
              <tr key={u.id} className="border-t border-navy/5">
                <td className="px-4 py-3">{u.full_name}</td><td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3"><select className="input w-auto py-1" disabled={u.id === me.id} value={u.role} onChange={(e) => patch(u.id, { role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
                <td className="px-4 py-3"><input type="checkbox" className="h-4 w-4 accent-[#D7B56D]" disabled={u.id === me.id} checked={u.is_active} onChange={(e) => patch(u.id, { is_active: e.target.checked })} /></td>
                <td className="px-4 py-3 text-navy/60">{fmtDate(u.last_login_at, i18n.language) || '—'}</td>
              </tr>))}</tbody></table>)}</Async>
      </div>
      <div className="[&_span]:text-white/70 [&_button]:text-gold"><Pagination meta={state.data?.meta} onPage={setPage} /></div>
    </div>
  );
}
