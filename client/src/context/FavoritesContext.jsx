import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const Ctx = createContext({ has: () => false, toggle: async () => {}, count: 0 });
export const useFavorites = () => useContext(Ctx);

// Keeps the ids of the logged-in user's favourite exhibits so every card can show its heart without its own request.
export function FavoritesProvider({ children }) {
  const { user } = useAuth() || {};
  const { t } = useTranslation();
  const toast = useToast();
  const [ids, setIds] = useState(() => new Set());

  useEffect(() => {
    if (!user) { setIds(new Set()); return undefined; }
    let live = true;
    api.get('/favorites/ids').then((r) => live && setIds(new Set(r.data.ids))).catch(() => {});
    return () => { live = false; };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = useCallback(async (id) => {
    const was = ids.has(id);
    const next = new Set(ids); was ? next.delete(id) : next.add(id);
    setIds(next); // optimistic: the heart flips immediately
    try { await (was ? api.delete(`/favorites/${id}`) : api.put(`/favorites/${id}`)); }
    catch { setIds(ids); toast?.(t('favorites.error'), 'error'); } // roll back if the server refused
  }, [ids, t, toast]);

  const value = useMemo(() => ({ has: (id) => ids.has(id), toggle, count: ids.size }), [ids, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
