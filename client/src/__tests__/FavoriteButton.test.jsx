import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import '../i18n';
import FavoriteButton from '../components/FavoriteButton';
import { FavoritesProvider } from '../context/FavoritesContext';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), delete: vi.fn() }));
vi.mock('../api/client', () => ({ api }));
const auth = vi.hoisted(() => ({ user: { id: 'u1' } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../context/ToastContext', () => ({ useToast: () => vi.fn() }));

const setup = () => render(<MemoryRouter><FavoritesProvider><FavoriteButton exhibitId={7} /></FavoritesProvider></MemoryRouter>);

describe('FavoriteButton', () => {
  beforeEach(() => { vi.clearAllMocks(); auth.user = { id: 'u1' }; api.get.mockResolvedValue({ data: { ids: [] } }); api.put.mockResolvedValue({}); api.delete.mockResolvedValue({}); });

  test('adds a favourite: the heart flips at once and the API is called', async () => {
    const user = userEvent.setup();
    setup();
    const btn = await screen.findByRole('button', { name: /add to favorites/i });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    await user.click(btn);
    expect(screen.getByRole('button', { name: /remove from favorites/i })).toHaveAttribute('aria-pressed', 'true');
    expect(api.put).toHaveBeenCalledWith('/favorites/7');
  });
  test('shows an already saved exhibit as pressed and removes it on click', async () => {
    api.get.mockResolvedValue({ data: { ids: [7] } });
    const user = userEvent.setup();
    setup();
    const btn = await screen.findByRole('button', { name: /remove from favorites/i });
    await user.click(btn);
    expect(api.delete).toHaveBeenCalledWith('/favorites/7');
    expect(await screen.findByRole('button', { name: /add to favorites/i })).toBeInTheDocument();
  });
  test('rolls back when the server refuses', async () => {
    api.put.mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    setup();
    await user.click(await screen.findByRole('button', { name: /add to favorites/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /add to favorites/i })).toHaveAttribute('aria-pressed', 'false'));
  });
  test('visitors who are not logged in get a login link instead of a button', () => {
    auth.user = null;
    setup();
    expect(screen.getByRole('link', { name: /log in to save favorites/i })).toHaveAttribute('href', '/login');
  });
});
