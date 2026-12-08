import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function AudioPlayer({ src, title, autoPlay = false }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);

  useEffect(() => { setPlaying(false); setTime(0); if (autoPlay) ref.current?.play().catch(() => {}); }, [src, autoPlay]);

  const toggle = () => (playing ? ref.current.pause() : ref.current.play().catch(() => {}));
  const cycleRate = () => { const n = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : 1; setRate(n); ref.current.playbackRate = n; };

  return (
    <div className="card flex flex-col gap-3 p-4" dir="ltr">
      <audio ref={ref} src={src} preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.target.currentTime)} onLoadedMetadata={(e) => setDur(e.target.duration || 0)} />
      {title && <div className="text-sm font-medium text-navy">{title}</div>}
      <div className="flex items-center gap-3">
        <button onClick={toggle} className="btn-gold min-w-24" aria-label={playing ? t('audio.pause') : t('audio.play')}>{playing ? t('audio.pause') : t('audio.play')}</button>
        <input type="range" min="0" max={dur || 0} step="0.1" value={time} aria-label={t('audio.seek')}
          onChange={(e) => { ref.current.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }}
          className="h-1 flex-1 cursor-pointer accent-[#D7B56D]" />
        <span className="w-24 text-end text-xs tabular-nums text-navy/60">{fmt(time)} / {fmt(dur)}</span>
        <button onClick={cycleRate} className="btn-outline px-3 py-1.5 text-xs" aria-label={t('audio.speed')}>{rate}×</button>
      </div>
    </div>
  );
}
