import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { errorMessage, fieldErrors } from '../api/client';
import { rules } from '../lib/validators';
import { useValidation } from '../lib/useValidation';
import FieldError from '../components/FieldError';

const LOGIN = { email: [rules.required(), rules.email()], password: [rules.required()] };
const REGISTER = { full_name: [rules.required(), rules.minLength(2), rules.maxLength(100)], email: [rules.required(), rules.email()], password: [rules.required(), rules.minLength(8), rules.maxLength(72)] };

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ full_name: '', email: '', password: '' });
  const [st, setSt] = useState({ busy: false, error: '', fields: {} });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const v = useValidation(isLogin ? LOGIN : REGISTER, f);

  const submit = async (e) => {
    e.preventDefault();
    if (!v.valid) { v.touchAll(); return; }
    setSt({ busy: true, error: '', fields: {} });
    try {
      if (isLogin) await login(f.email, f.password); else await register(f);
      nav(loc.state?.from || '/', { replace: true });
    } catch (err) {
      setSt({ busy: false, error: err?.response?.status === 401 ? t('auth.invalid') : errorMessage(err), fields: fieldErrors(err) });
    }
  };

  return (
    <div className="container-x flex justify-center py-16">
      <form onSubmit={submit} noValidate className="card w-full max-w-md space-y-4 p-8">
        <h1 className="text-3xl">{isLogin ? t('auth.loginTitle') : t('auth.registerTitle')}</h1>
        {loc.state?.from && <p className="rounded bg-amber-50 p-3 text-sm text-amber-900">{t('auth.required')}</p>}
        {!isLogin && <label className="block text-sm"><span className="mb-1 block text-navy/70">{t('auth.name')}</span><input required className="input" value={f.full_name} onChange={set('full_name')} {...v.props('full_name')} /><FieldError name="full_name" message={v.message('full_name')} />{st.fields.full_name && <span className="text-xs text-red-700">{st.fields.full_name[0]}</span>}</label>}
        <label className="block text-sm"><span className="mb-1 block text-navy/70">{t('auth.email')}</span><input required type="email" autoComplete="email" className="input" value={f.email} onChange={set('email')} {...v.props('email')} /><FieldError name="email" message={v.message('email')} />{st.fields.email && <span className="text-xs text-red-700">{st.fields.email[0]}</span>}</label>
        <label className="block text-sm"><span className="mb-1 block text-navy/70">{t('auth.password')}</span><input required type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} className="input" value={f.password} onChange={set('password')} {...v.props('password')} /><FieldError name="password" message={v.message('password')} />
          {!isLogin && <span className="text-xs text-navy/50">{t('auth.passwordHint')}</span>}{st.fields.password && <span className="block text-xs text-red-700">{st.fields.password[0]}</span>}</label>
        {st.error && <div className="rounded bg-red-50 p-3 text-sm text-red-800" role="alert">{st.error}</div>}
        <button className="btn-gold w-full" disabled={st.busy}>{st.busy ? t('common.loading') : isLogin ? t('auth.login') : t('auth.register')}</button>
        <p className="text-center text-sm text-navy/70">{isLogin ? t('auth.noAccount') : t('auth.haveAccount')} <Link className="text-gold-dark hover:underline" to={isLogin ? '/register' : '/login'} state={loc.state}>{isLogin ? t('auth.register') : t('auth.login')}</Link></p>
      </form>
    </div>
  );
}
