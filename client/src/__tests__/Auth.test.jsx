import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import '../i18n';
import Auth from '../pages/Auth';

const login = vi.fn().mockResolvedValue({});
const register = vi.fn().mockResolvedValue({});
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login, register }) }));

const setup = (mode) => render(<MemoryRouter><Auth mode={mode} /></MemoryRouter>);

describe('login / register forms (real-time validation)', () => {
  test('shows an email error after the field is left, and clears it when corrected', async () => {
    const user = userEvent.setup();
    setup('login');
    const email = screen.getByLabelText(/email/i);
    await user.type(email, 'nope');
    expect(screen.queryByRole('alert')).toBeNull(); // not shouted at while typing the first characters
    await user.tab();
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    await user.clear(email); await user.type(email, 'me@example.com'); await user.tab();
    expect(screen.queryByText(/valid email/i)).toBeNull();
  });
  test('does not call the API while the form is invalid, and shows every error', async () => {
    const user = userEvent.setup();
    login.mockClear();
    setup('login');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    expect(login).not.toHaveBeenCalled();
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThanOrEqual(2);
  });
  test('submits valid credentials', async () => {
    const user = userEvent.setup();
    login.mockClear();
    setup('login');
    await user.type(screen.getByLabelText(/email/i), 'me@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret-pass');
    await user.click(screen.getByRole('button', { name: /log in/i }));
    expect(login).toHaveBeenCalledWith('me@example.com', 'secret-pass');
  });
  test('register enforces the 8 character password rule', async () => {
    const user = userEvent.setup();
    register.mockClear();
    setup('register');
    await user.type(screen.getByLabelText(/full name/i), 'Test User');
    await user.type(screen.getByLabelText(/email/i), 'me@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.tab();
    expect(await screen.findByText(/at least 8 characters/i, { selector: '[role="alert"]' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(register).not.toHaveBeenCalled();
  });
});
