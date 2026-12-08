import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

const auth = vi.hoisted(() => ({ user: null, loading: false }));
vi.mock('../context/AuthContext', async () => ({
  useAuth: () => auth,
  isStaff: (u) => u && ['staff', 'super_admin'].includes(u.role),
}));
vi.mock('../components/StateBlock', () => ({ Loading: () => <div>loading…</div> }));

const at = (path, element) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<div>home page</div>} />
      <Route path="/login" element={<div>login page</div>} />
      <Route path="/area" element={element} />
    </Routes>
  </MemoryRouter>);

describe('route guards', () => {
  test('anonymous visitors are sent to the login page', () => {
    Object.assign(auth, { user: null, loading: false });
    at('/area', <ProtectedRoute><div>secret</div></ProtectedRoute>);
    expect(screen.getByText('login page')).toBeInTheDocument();
    expect(screen.queryByText('secret')).toBeNull();
  });
  test('a plain visitor cannot enter a staff route', () => {
    Object.assign(auth, { user: { role: 'visitor' }, loading: false });
    at('/area', <ProtectedRoute staff><div>admin area</div></ProtectedRoute>);
    expect(screen.getByText('home page')).toBeInTheDocument();
  });
  test('staff can enter a staff route but not a super-admin-only route', () => {
    Object.assign(auth, { user: { role: 'staff' }, loading: false });
    const { unmount } = at('/area', <ProtectedRoute staff><div>admin area</div></ProtectedRoute>);
    expect(screen.getByText('admin area')).toBeInTheDocument();
    unmount();
    at('/area', <ProtectedRoute admin><div>users page</div></ProtectedRoute>);
    expect(screen.getByText('home page')).toBeInTheDocument();
  });
  test('shows a loading state while the session is being checked', () => {
    Object.assign(auth, { user: null, loading: true });
    at('/area', <ProtectedRoute><div>secret</div></ProtectedRoute>);
    expect(screen.getByText('loading…')).toBeInTheDocument();
  });
});
