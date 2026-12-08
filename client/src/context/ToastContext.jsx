import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useTranslation } from 'react-i18next';
import { SOCKET_URL } from '../api/client';
import { useAuth, isStaff } from './AuthContext';

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

// Toasts + the real-time WebSocket connection (scan progress, review decisions, new reviews for staff).
export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [items, setItems] = useState([]);

  const push = useCallback((text, kind = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, text, kind }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 5000);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const socket = io(SOCKET_URL, { withCredentials: true, transports: ['websocket', 'polling'] });
    socket.on('scan:updated', (p) => {
      window.dispatchEvent(new CustomEvent('gem:scan', { detail: p }));
      if (['needs_review', 'failed'].includes(p.status)) push(t('toast.scanUpdated', { status: t(`result.stage.${p.status}`) }), p.status === 'failed' ? 'error' : 'success');
    });
    socket.on('translation:reviewed', (p) => {
      window.dispatchEvent(new CustomEvent('gem:scan', { detail: { id: p.scanId, status: 'completed' } }));
      push(t('toast.reviewed'), 'success');
    });
    if (isStaff(user)) socket.on('review:new', () => { window.dispatchEvent(new CustomEvent('gem:review')); push(t('toast.newReview')); });
    return () => socket.close();
  }, [user, t, push]);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 end-4 z-[100] flex w-80 max-w-[90vw] flex-col gap-2" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`pointer-events-auto animate-fadeUp rounded-lg px-4 py-3 text-sm shadow-lg ${i.kind === 'error' ? 'bg-red-700 text-white' : i.kind === 'success' ? 'bg-navy text-gold' : 'bg-navy text-white'}`}>{i.text}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
