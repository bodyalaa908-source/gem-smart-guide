import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, isStaff } from '../context/AuthContext';
import SearchBar from './SearchBar';

const links = [['/', 'nav.home'], ['/exhibits', 'nav.exhibits'], ['/services', 'nav.services'], ['/guide', 'nav.guide'], ['/translator', 'nav.translator'], ['/faq', 'nav.faq']];

export function LangSwitch({ className = '' }) {
  const { i18n } = useTranslation();
  const { setLang } = useAuth();
  const next = i18n.language === 'ar' ? 'en' : 'ar';
  return (
    <button onClick={() => setLang(next)} className={`rounded border border-gold px-3 py-1 text-sm text-gold transition hover:bg-gold hover:text-navy ${className}`} aria-label="Switch language">
      {next === 'ar' ? 'العربية' : 'English'}
    </button>
  );
}

function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const cls = ({ isActive }) => `rounded px-2 py-1 text-sm transition ${isActive ? 'text-gold' : 'text-white/80 hover:text-gold'}`;
  return (
    <header className="sticky top-0 z-50 bg-navy/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link to="/" className="font-serif text-xl text-gold">GEM Smart Guide</Link>
        <nav className="hidden items-center gap-3 lg:flex" aria-label="main">
          {links.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{t(k)}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LangSwitch />
          {user ? (
            <>
              {isStaff(user) && <Link to="/admin" className="btn-gold px-3 py-1.5">{t('nav.admin')}</Link>}
              <Link to="/favorites" className="text-sm text-white/80 hover:text-gold">{t('nav.favorites')}</Link>
              <Link to="/translator/history" className="text-sm text-white/80 hover:text-gold">{t('nav.history')}</Link>
              <button onClick={logout} className="text-sm text-white/60 hover:text-gold">{t('nav.logout')}</button>
            </>
          ) : <Link to="/login" className="btn-gold px-4 py-1.5">{t('nav.login')}</Link>}
        </div>
        <button className="rounded border border-gold/50 px-3 py-1 text-sm text-gold lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>{t('nav.menu')}</button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-white/10 px-5 py-4 lg:hidden" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}><SearchBar /></div>
          {links.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `block py-1.5 ${isActive ? 'text-gold' : 'text-white/80'}`}>{t(k)}</NavLink>)}
          <div className="flex items-center gap-3 pt-2" onClick={(e) => e.stopPropagation()}>
            <LangSwitch />
            {user ? <button onClick={logout} className="text-sm text-white/70">{t('nav.logout')}</button> : <Link to="/login" className="btn-gold px-4 py-1.5">{t('nav.login')}</Link>}
            {isStaff(user) && <Link to="/admin" className="text-sm text-gold">{t('nav.admin')}</Link>}
            {user && <Link to="/favorites" className="text-sm text-white/80">{t('nav.favorites')}</Link>}
            {user && <Link to="/translator/history" className="text-sm text-white/80">{t('nav.history')}</Link>}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="mt-24 bg-navy text-white/70">
      <div className="container-x grid gap-8 py-12 md:grid-cols-3">
        <div><div className="font-serif text-xl text-gold">GEM Smart Guide</div><p className="mt-3 text-sm">{t('footer.tagline')}</p></div>
        <div><div className="mb-3 text-sm font-semibold text-white">{t('footer.explore')}</div>
          <ul className="space-y-2 text-sm">{links.slice(1, 5).map(([to, k]) => <li key={to}><Link className="hover:text-gold" to={to}>{t(k)}</Link></li>)}</ul></div>
        <div><div className="mb-3 text-sm font-semibold text-white">{t('footer.help')}</div>
          <ul className="space-y-2 text-sm"><li><Link className="hover:text-gold" to="/faq">{t('nav.faq')}</Link></li><li><Link className="hover:text-gold" to="/about">{t('nav.about')}</Link></li><li><Link className="hover:text-gold" to="/contact">{t('nav.contact')}</Link></li></ul></div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">{t('footer.unofficial')} · © {new Date().getFullYear()} {t('footer.rights')}</div>
    </footer>
  );
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
