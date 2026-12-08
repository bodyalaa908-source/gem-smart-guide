import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Rotate in 90° steps and trim each edge with sliders; renders the result to a JPEG blob.
export default function ImageCropper({ file, onChange, onError }) {
  const { t } = useTranslation();
  const [img, setImg] = useState(null);
  const [rot, setRot] = useState(0);
  const [crop, setCrop] = useState({ l: 0, r: 0, t: 0, b: 0 });
  const canvas = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => { setImg(i); setRot(0); setCrop({ l: 0, r: 0, t: 0, b: 0 }); };
    i.onerror = () => onError?.();
    i.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!img) return;
    const swap = rot % 180 !== 0;
    const w = swap ? img.height : img.width;
    const h = swap ? img.width : img.height;
    const full = document.createElement('canvas');
    full.width = w; full.height = h;
    const c = full.getContext('2d');
    c.translate(w / 2, h / 2); c.rotate((rot * Math.PI) / 180);
    c.drawImage(img, -img.width / 2, -img.height / 2);
    const sx = Math.round((crop.l / 100) * w), sy = Math.round((crop.t / 100) * h);
    const sw = Math.max(20, Math.round(w - sx - (crop.r / 100) * w)), sh = Math.max(20, Math.round(h - sy - (crop.b / 100) * h));
    const out = canvas.current;
    const scale = Math.min(1, 2000 / Math.max(sw, sh));
    out.width = Math.round(sw * scale); out.height = Math.round(sh * scale);
    out.getContext('2d').drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
    out.toBlob((b) => b && onChange(new File([b], 'inscription.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, rot, crop]);

  const slider = (key, label) => (
    <label className="flex items-center gap-2 text-xs text-navy/70">
      <span className="w-14">{label}</span>
      <input type="range" min="0" max="45" value={crop[key]} onChange={(e) => setCrop({ ...crop, [key]: Number(e.target.value) })} className="flex-1 accent-[#D7B56D]" />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-center overflow-hidden rounded-lg bg-navy p-2"><canvas ref={canvas} className="max-h-[420px] max-w-full" aria-label={t('translator.preview')} /></div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-outline" onClick={() => setRot((r) => (r + 270) % 360)}>↺ {t('translator.rotate')}</button>
        <button type="button" className="btn-outline" onClick={() => setRot((r) => (r + 90) % 360)}>↻ {t('translator.rotate')}</button>
        <button type="button" className="btn-outline" onClick={() => { setRot(0); setCrop({ l: 0, r: 0, t: 0, b: 0 }); }}>{t('translator.reset')}</button>
      </div>
      <div>
        <div className="mb-2 text-sm font-medium text-navy">{t('translator.crop')} <span className="font-normal text-navy/50">· {t('translator.cropHelp')}</span></div>
        <div className="grid gap-2 sm:grid-cols-2">{slider('l', t('translator.left'))}{slider('r', t('translator.right'))}{slider('t', t('translator.top'))}{slider('b', t('translator.bottom'))}</div>
      </div>
    </div>
  );
}
