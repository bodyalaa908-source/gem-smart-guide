import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { applyDirection } from '../i18n';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const isStaff = (u) => u && ['staff', 'super_admin'].includes(u.role);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const setLang = useCallback((lng) => {
    i18n.changeLanguage(lng);
    applyDirection(lng);
    if (user) api.patch('/users/me', { preferred_lang: lng }).catch(() => {});
  }, [i18n, user]);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    setUser(r.data.user);
    if (r.data.user.preferred_lang && r.data.user.preferred_lang !== i18n.language) { i18n.changeLanguage(r.data.user.preferred_lang); applyDirection(r.data.user.preferred_lang); }
    return r.data.user;
  };
  const register = async (payload) => {
    const r = await api.post('/auth/register', { ...payload, preferred_lang: i18n.language });
    setUser(r.data.user);
    return r.data.user;
  };
  const logout = async () => { await api.post('/auth/logout'); setUser(null); };

  return <Ctx.Provider value={{ user, loading, login, register, logout, setLang }}>{children}</Ctx.Provider>;
}
