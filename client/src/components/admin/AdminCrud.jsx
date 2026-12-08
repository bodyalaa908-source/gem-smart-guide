import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, errorMessage, fieldErrors } from '../../api/client';
import { useFetch } from '../../lib/useFetch';
import { pick } from '../../lib/i18nHelpers';
import { Async } from '../StateBlock';
import Pagination from '../Pagination';
import ConfirmDialog from '../ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { FormFields, buildPayload, initialValues, validateFields } from './FormFields';

/**
 * Config-driven admin table: server-side search, sort, filters, pagination;
 * create/edit modal with server validation errors; confirmation before delete.
 */
export default function AdminCrud({ title, endpoint, columns, fields, sorts, filters = [], listParams = {}, extras, canDelete = true, readOnlyKeys }) {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [sort, setSort] = useState(sorts[0].value);
  const [fv, setFv] = useState({});
  const [modal, setModal] = useState(null); // { row|null }
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false); // true after a failed save attempt: shows every client-side error
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);

  useEffect(() => { const id = setTimeout(() => { setDebounced(q.trim()); setPage(1); }, 300); return () => clearTimeout(id); }, [q]);

  const params = { page, limit: 10, sort, all: 1, q: debounced || undefined, ...listParams, ...Object.fromEntries(Object.entries(fv).filter(([, v]) => v)) };
  const list = useFetch(endpoint, params);

  const openEdit = async (row) => {
    try {
      const full = row ? (await api.get(`${endpoint}/${row.id}`)).data : null;
      setValues(initialValues(fields, full)); setErrors({}); setAttempted(false); setModal({ row: full });
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  const save = async (e) => {
    e.preventDefault();
    if (Object.keys(validateFields(fields, values)).length) { setAttempted(true); return; }
    setSaving(true); setErrors({});
    try {
      const payload = buildPayload(fields, values);
      const res = modal.row ? await api.put(`${endpoint}/${modal.row.id}`, payload) : await api.post(endpoint, payload);
      toast(t('common.saved'), 'success'); list.reload();
      if (modal.row) setModal(null); else setModal({ row: res.data }); // after creating, stay open so media can be added
      if (!modal.row && !extras) setModal(null);
    } catch (err) { setErrors(fieldErrors(err)); toast(errorMessage(err), 'error'); }
    finally { setSaving(false); }
  };

  const remove = async () => {
    try { await api.delete(`${endpoint}/${del.id}`); toast(t('common.saved'), 'success'); setDel(null); list.reload(); }
    catch (e) { toast(errorMessage(e), 'error'); setDel(null); }
  };

  const cell = (c, row) => {
    if (c.render) return c.render(row, l, t);
    const v = c.lang ? pick(row, c.key, l) : row[c.key];
    if (typeof v === 'boolean') return <span className={`badge ${v ? 'bg-emerald-100 text-emerald-800' : 'bg-navy/10 text-navy/60'}`}>{v ? t('common.yesLabel') : t('common.noLabel')}</span>;
    if (v == null || v === '') return '—';
    return String(v).length > 70 ? `${String(v).slice(0, 70)}…` : String(v);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl text-white">{title}</h1>
        {fields && <button className="btn-gold" onClick={() => openEdit(null)}>{t('admin.newItem')}</button>}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('common.search')} />
        <select className="input w-auto" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label={t('common.sort')}>
          {sorts.map((s) => <option key={s.value} value={s.value}>{t('common.sort')}: {t(s.label)}</option>)}
        </select>
        {filters.map((f) => <FilterSelect key={f.name} f={f} value={fv[f.name] || ''} onChange={(v) => { setFv({ ...fv, [f.name]: v }); setPage(1); }} />)}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl bg-white text-ink">
        <Async state={list} empty={t('admin.noRows')}>{(d) => (
          <>
            <table className="w-full text-start text-sm">
              <thead className="bg-navy-700 text-gold"><tr>{columns.map((c) => <th key={c.key} className="px-4 py-3 text-start font-medium">{t(`fields.${c.key}`, { defaultValue: c.key })}</th>)}<th className="px-4 py-3 text-start font-medium">{t('common.actions')}</th></tr></thead>
              <tbody>{d.data.map((row) => (
                <tr key={row.id} className="border-t border-navy/5 hover:bg-gold/5">
                  {columns.map((c) => <td key={c.key} className="px-4 py-3">{cell(c, row)}</td>)}
                  <td className="whitespace-nowrap px-4 py-3">
                    {fields && <button className="me-3 text-gold-dark hover:underline" onClick={() => openEdit(row)}>{t('common.edit')}</button>}
                    {canDelete && <button className="text-red-700 hover:underline" onClick={() => setDel(row)}>{t('common.delete')}</button>}
                  </td>
                </tr>))}</tbody>
            </table>
            <div className="border-t border-navy/5 px-4 py-3 text-xs text-navy/60">{t('common.total', { count: d.meta.total })}</div>
          </>)}</Async>
      </div>
      <div className="[&_span]:text-white/70 [&_button]:text-gold"><Pagination meta={list.data?.meta} onPage={setPage} /></div>

      {modal && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/60 p-4">
          <div className="card my-8 w-full max-w-3xl p-6 text-ink">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-2xl">{modal.row ? t('admin.editItem') : t('admin.newItem')}</h2><button className="text-2xl text-navy/50" onClick={() => setModal(null)} aria-label={t('common.close')}>×</button></div>
            <form onSubmit={save}>
              <FormFields fields={fields} values={values} setValues={setValues} errors={errors} editing={!!modal.row} showAll={attempted} />
              <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn-outline" onClick={() => setModal(null)}>{t('common.close')}</button><button className="btn-gold" disabled={saving}>{saving ? t('common.loading') : t('common.save')}</button></div>
            </form>
            {modal.row && extras && <div className="mt-8 border-t border-navy/10 pt-6">{extras(modal.row)}</div>}
          </div>
        </div>
      )}
      <ConfirmDialog open={!!del} text={t('admin.deleteConfirm')} onCancel={() => setDel(null)} onConfirm={remove} />
    </div>
  );
}

function FilterSelect({ f, value, onChange }) {
  const { t, i18n } = useTranslation();
  const remote = useFetch(f.optionsFrom?.url, f.optionsFrom?.params, !!f.optionsFrom);
  const opts = f.options || remote.data?.data?.map((r) => ({ value: r[f.optionsFrom.valueKey || 'id'], label: pick(r, 'name', i18n.language) })) || [];
  return (
    <select className="input w-auto" value={value} onChange={(e) => onChange(e.target.value)} aria-label={t(f.label)}>
      <option value="">{t(f.label)}: {t('common.all')}</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.labelKey ? t(o.labelKey) : o.label}</option>)}
    </select>
  );
}
