import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../../lib/useFetch';
import { fmtDate, pick } from '../../lib/i18nHelpers';
import { Async } from '../../components/StateBlock';

const GOLD = '#D7B56D';
const PIE = ['#D7B56D', '#8fa3b8', '#5b7a99', '#b8975a', '#c0504d'];

function Panel({ title, children }) {
  return <section className="rounded-xl bg-navy-700 p-5 ring-1 ring-white/10"><h2 className="mb-4 text-lg text-gold">{title}</h2>{children}</section>;
}

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const state = useFetch('/admin/stats');
  return (
    <div>
      <h1 className="mb-6 text-3xl text-white">{t('admin.dashboard')}</h1>
      <Async state={state}>{(s) => (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Object.entries(s.totals).map(([k, v]) => (
              <div key={k} className="rounded-xl bg-navy-700 p-5 ring-1 ring-white/10"><div className="text-3xl font-semibold text-gold tabular-nums">{v}</div><div className="mt-1 text-sm text-white/70">{t(`admin.stats.${k}`)}</div></div>))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title={t('admin.searchesPerDay')}>
              <div className="h-60" dir="ltr"><ResponsiveContainer><LineChart data={s.searchesPerDay}><CartesianGrid stroke="#ffffff20" /><XAxis dataKey="day" tickFormatter={(d) => d.slice(5)} stroke="#ffffff90" fontSize={11} /><YAxis allowDecimals={false} stroke="#ffffff90" fontSize={11} /><Tooltip contentStyle={{ background: '#101B2A', border: '1px solid #D7B56D' }} /><Line type="monotone" dataKey="count" stroke={GOLD} strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
            </Panel>
            <Panel title={t('admin.topSearches')}>
              {s.topSearches.length === 0 ? <p className="text-sm text-white/60">{t('common.empty')}</p> :
                <div className="h-60" dir="ltr"><ResponsiveContainer><BarChart data={s.topSearches} layout="vertical" margin={{ left: 20 }}><CartesianGrid stroke="#ffffff20" /><XAxis type="number" allowDecimals={false} stroke="#ffffff90" fontSize={11} /><YAxis type="category" dataKey="query" width={90} stroke="#ffffff90" fontSize={11} /><Tooltip contentStyle={{ background: '#101B2A', border: '1px solid #D7B56D' }} /><Bar dataKey="count" fill={GOLD} /></BarChart></ResponsiveContainer></div>}
            </Panel>
            <Panel title={t('admin.topExhibits')}>
              <ol className="space-y-2 text-sm">{s.topExhibits.map((e) => <li key={e.id} className="flex justify-between"><Link className="hover:text-gold" to={`/exhibits/${e.slug}`}>{pick(e, 'name', l)}</Link><span className="tabular-nums text-gold">{e.view_count}</span></li>)}</ol>
            </Panel>
            <Panel title={t('admin.scansByStatus')}>
              {s.scansByStatus.length === 0 ? <p className="text-sm text-white/60">{t('common.empty')}</p> :
                <div className="h-52" dir="ltr"><ResponsiveContainer><PieChart><Pie data={s.scansByStatus} dataKey="count" nameKey="status" outerRadius={80} label={(e) => e.status}>{s.scansByStatus.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip contentStyle={{ background: '#101B2A', border: '1px solid #D7B56D' }} /></PieChart></ResponsiveContainer></div>}
            </Panel>
          </div>
          <Panel title={t('admin.recent')}>
            <ul className="divide-y divide-white/10 text-sm">{s.recentActivity.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2"><span><span className="text-gold">{a.action}</span> {a.entity_type && `· ${a.entity_type} ${a.entity_id ?? ''}`}</span><span className="text-white/60">{a.user_email || '—'} · {fmtDate(a.created_at, l)}</span></li>)}</ul>
          </Panel>
        </div>)}</Async>
    </div>
  );
}
