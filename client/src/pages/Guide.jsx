import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errorMessage } from '../api/client';
import { useFetch } from '../lib/useFetch';
import { pick } from '../lib/i18nHelpers';
import { Async, VerifyBadge } from '../components/StateBlock';
import { useAuth, isStaff } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// The map is the picture /map.png (official GEM Complex map). A location stores map_x / map_y as 0-100 percentages of the
// picture's width / height; the canvas is 100 wide and 100 * (picture height / width) tall, so pins stay on the same spot at any size.
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const MAP_IMAGE = '/map.png';

export default function Guide() {
  const { t, i18n } = useTranslation();
  const l = i18n.language;
  const { user } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [placing, setPlacing] = useState(false);
  const [img, setImg] = useState(null); // { ratio } once /map.png has loaded
  const state = useFetch('/locations', { limit: 100, ...(isStaff(user) ? { all: 1 } : {}) });
  const selected = sp.get('location');
  const staff = isStaff(user);
  const H = img?.ratio ?? 0.7; // canvas height / width

  useEffect(() => { // only draw the background if the file really exists
    const i = new Image(); i.onload = () => setImg({ ratio: i.naturalHeight / i.naturalWidth }); i.src = MAP_IMAGE;
  }, []);

  const placePin = async (ev, cur) => {
    const svg = ev.currentTarget;
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const map_x = Math.round(clamp(p.x, 0, 100) * 10) / 10, map_y = Math.round(clamp(p.y / H, 0, 100) * 10) / 10;
    try {
      await api.put(`/locations/${cur.id}`, { map_x, map_y });
      toast(t('guide.pinSaved'), 'success'); setPlacing(false); state.reload();
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">{t('guide.title')}</h1>
      <p className="mt-2 text-navy/60">{t('guide.subtitle')}</p>
      <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t('guide.disclaimer')}</p>
      <Async state={state.loading && state.data ? { ...state, loading: false } : state} empty={t('common.empty')}>{(d) => {
        const all = d.data;
        const placed = all.filter((x) => x.map_x != null && x.map_y != null);
        const filtered = all.filter((x) => !q.trim() || `${x.name_en} ${x.name_ar}`.toLowerCase().includes(q.trim().toLowerCase()));
        const a = all.find((x) => String(x.id) === from), b = all.find((x) => String(x.id) === to);
        const cur = all.find((x) => x.slug === selected);
        const canLine = a && b && a.map_x != null && b.map_x != null && a.id !== b.id;
        return (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="card p-3">
              <svg viewBox={`0 0 100 ${(100 * H).toFixed(2)}`} className={`w-full rounded-lg ${img ? 'bg-white ring-1 ring-navy/10' : 'bg-navy'} ${placing ? 'cursor-crosshair' : ''}`} role="img" aria-label={t('guide.title')}
                onClick={placing && cur ? (e) => placePin(e, cur) : undefined}>
                <defs><pattern id="g" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#D7B56D" strokeOpacity=".12" strokeWidth=".15" /></pattern></defs>
                {img ? <image href={MAP_IMAGE} x="0" y="0" width="100" height={100 * H} /> : <rect width="100" height={100 * H} fill="url(#g)" />}
                {canLine && <line x1={a.map_x} y1={a.map_y * H} x2={b.map_x} y2={b.map_y * H} stroke="#101B2A" strokeWidth=".5" strokeDasharray="1.5 1" />}
                {placed.map((p) => {
                  const on = p.slug === selected || String(p.id) === from || String(p.id) === to;
                  // The picture already carries its own labels, so a pin shows its name only when selected or part of the route
                  // (hover shows it for the rest). Labels stay inside the canvas: left-/right-aligned near the edges.
                  const anchor = p.map_x < 15 ? 'start' : p.map_x > 85 ? 'end' : 'middle';
                  const dx = anchor === 'start' ? -1 : anchor === 'end' ? 1 : 0;
                  return (
                    <g key={p.id} transform={`translate(${p.map_x} ${p.map_y * H})`} onClick={placing ? undefined : () => setSp({ location: p.slug })} style={{ cursor: placing ? 'inherit' : 'pointer' }}>
                      <title>{pick(p, 'name', l)}</title>
                      <circle r={on ? 2.4 : 1.7} fill={on ? '#D7B56D' : '#101B2A'} stroke={on ? '#101B2A' : '#fff'} strokeWidth=".5" />
                      {on && <text x={dx} y={p.map_y * H < 6 ? 6 : -3.2} textAnchor={anchor} fontSize="2.6" fontWeight="700" fill="#101B2A" stroke="#fff" strokeWidth=".8" paintOrder="stroke" style={{ pointerEvents: 'none' }}>{pick(p, 'name', l)}</text>}
                    </g>
                  );
                })}
              </svg>
              {placed.length === 0 && <p className="p-3 text-sm text-navy/60">{t('guide.noCoords')}</p>}

              {staff && (
                <div className="mt-3 rounded-lg bg-navy/5 p-3 text-sm">
                  {!cur ? t('guide.placeSelect') : (
                    <div className="flex flex-wrap items-center gap-3">
                      <span>{pick(cur, 'name', l)}: {cur.map_x != null ? `${cur.map_x}, ${cur.map_y}` : t('guide.noCoords')}</span>
                      <button className={placing ? 'btn-gold' : 'btn-outline'} onClick={() => setPlacing((v) => !v)}>{placing ? t('guide.placeCancel') : t('guide.placeStart')}</button>
                      {placing && <span className="text-amber-800">{t('guide.placeHint')}</span>}
                    </div>)}
                </div>
              )}

              <div className="mt-4 grid gap-3 p-2 sm:grid-cols-2">
                {[[t('guide.from'), from, setFrom], [t('guide.to'), to, setTo]].map(([label, v, set]) => (
                  <label key={label} className="text-sm"><span className="mb-1 block text-navy/70">{label}</span>
                    <select className="input" value={v} onChange={(e) => set(e.target.value)}><option value="">{t('common.select')}</option>{all.map((x) => <option key={x.id} value={x.id}>{pick(x, 'name', l)}</option>)}</select></label>
                ))}
              </div>
              <div className="p-3 text-sm text-navy/70">
                {!a || !b ? t('guide.pickBoth') : (
                  <>
                    <p>{canLine ? t('guide.straight') : t('guide.noCoords')}</p>
                    {a.floor_label && b.floor_label && <p className="mt-1">{a.floor_label === b.floor_label ? t('guide.sameFloor') : t('guide.differentFloor', { a: a.floor_label, b: b.floor_label })}</p>}
                  </>)}
              </div>
            </div>
            <aside>
              <input className="input" placeholder={t('guide.searchLoc')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('common.search')} />
              <ul className="mt-4 space-y-2">
                {filtered.map((x) => (
                  <li key={x.id}><button onClick={() => { setSp({ location: x.slug }); setPlacing(false); }} className={`card w-full p-4 text-start ${x.slug === selected ? 'ring-2 ring-gold' : ''}`}>
                    <div className="flex items-center justify-between gap-2"><span className="font-medium text-navy">{pick(x, 'name', l)}</span><VerifyBadge show={x.needs_verification} /></div>
                    {x.floor_label && <div className="text-xs text-navy/60">{t('guide.floor')}: {x.floor_label}</div>}
                    {x.slug === selected && <p className="mt-2 text-sm text-navy/70">{pick(x, 'description', l)}{x.map_x == null && <><br /><span className="text-amber-800">{t('guide.noCoords')}</span></>}</p>}
                  </button></li>))}
                {filtered.length === 0 && <li className="text-sm text-navy/60">{t('search.noResults')}</li>}
              </ul>
            </aside>
          </div>
        );
      }}</Async>
    </div>
  );
}

