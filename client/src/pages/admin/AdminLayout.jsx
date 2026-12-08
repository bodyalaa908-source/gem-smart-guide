import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { LangSwitch } from '../../components/Layout';

const nav = [
  ['/admin', 'admin.dashboard', true], ['/admin/exhibits', 'admin.exhibits'], ['/admin/faqs', 'admin.faqs'], ['/admin/facilities', 'admin.facilities'],
  ['/admin/locations', 'admin.locations'], ['/admin/info', 'admin.info'], ['/admin/categories', 'admin.categories'], ['/admin/dictionary', 'admin.dictionary'],
  ['/admin/reviews', 'admin.reviews'], ['/admin/messages', 'admin.messages'], ['/admin/users', 'admin.users', false, true],
];

export default function AdminLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-navy text-white md:flex">
      <aside className="border-b border-white/10 bg-navy-700 p-4 md:min-h-screen md:w-64 md:border-b-0 md:border-e">
        <Link to="/admin" className="block font-serif text-xl text-gold">GEM Smart Guide</Link>
        <div className="text-xs text-white/50">{t('admin.title')}</div>
        <nav className="mt-5 flex gap-1 overflow-x-auto md:flex-col" aria-label="admin">
          {nav.filter(([, , , adminOnly]) => !adminOnly || user.role === 'super_admin').map(([to, k, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-gold text-navy' : 'text-white/75 hover:bg-white/10'}`}>{t(k)}</NavLink>
          ))}
        </nav>
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4 text-sm">
          <LangSwitch /><Link to="/" className="text-white/70 hover:text-gold">{t('admin.backToSite')}</Link><button onClick={logout} className="text-white/50 hover:text-gold">{t('nav.logout')}</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8"><Outlet /></main>
    </div>
  );
}
