import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Loading } from './components/StateBlock';
import Home from './pages/Home';
import Exhibits from './pages/Exhibits';
import ExhibitDetail from './pages/ExhibitDetail';
import Search from './pages/Search';
import Services from './pages/Services';
import Faq from './pages/Faq';
import Guide from './pages/Guide';
import About from './pages/About';
import Contact from './pages/Contact';
import Auth from './pages/Auth';
import Translator from './pages/Translator';
import ScanResult from './pages/ScanResult';
import History from './pages/History';
import Favorites from './pages/Favorites';
import QrRedirect from './pages/QrRedirect';
import NotFound from './pages/NotFound';

// The admin area is code-split so visitors never download it.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Messages = lazy(() => import('./pages/admin/Messages'));
const Users = lazy(() => import('./pages/admin/Users'));
const wrap = (name) => lazy(() => import('./pages/admin/CrudPages').then((m) => ({ default: m[name] })));
const ExhibitsAdmin = wrap('ExhibitsAdmin'), FaqsAdmin = wrap('FaqsAdmin'), FacilitiesAdmin = wrap('FacilitiesAdmin'), LocationsAdmin = wrap('LocationsAdmin'),
  InfoAdmin = wrap('InfoAdmin'), CategoriesAdmin = wrap('CategoriesAdmin'), DictionaryAdmin = wrap('DictionaryAdmin');
const ReviewQueue = lazy(() => import('./pages/admin/Reviews').then((m) => ({ default: m.ReviewQueue })));
const ReviewDetail = lazy(() => import('./pages/admin/Reviews').then((m) => ({ default: m.ReviewDetail })));

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="exhibits" element={<Exhibits />} />
          <Route path="exhibits/:slug" element={<ExhibitDetail />} />
          <Route path="search" element={<Search />} />
          <Route path="services" element={<Services />} />
          <Route path="faq" element={<Faq />} />
          <Route path="guide" element={<Guide />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="register" element={<Auth mode="register" />} />
          <Route path="translator" element={<Translator />} />
          <Route path="translator/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
          <Route path="translator/scans/:id" element={<ProtectedRoute><ScanResult /></ProtectedRoute>} />
          <Route path="favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
          <Route path="qr/:code" element={<QrRedirect />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<ProtectedRoute staff><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="exhibits" element={<ExhibitsAdmin />} />
          <Route path="faqs" element={<FaqsAdmin />} />
          <Route path="facilities" element={<FacilitiesAdmin />} />
          <Route path="locations" element={<LocationsAdmin />} />
          <Route path="info" element={<InfoAdmin />} />
          <Route path="categories" element={<CategoriesAdmin />} />
          <Route path="dictionary" element={<DictionaryAdmin />} />
          <Route path="reviews" element={<ReviewQueue />} />
          <Route path="reviews/:id" element={<ReviewDetail />} />
          <Route path="messages" element={<Messages />} />
          <Route path="users" element={<ProtectedRoute admin><Users /></ProtectedRoute>} />
        </Route>
      </Routes>
    </Suspense>
  );
}
