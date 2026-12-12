import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../api/client';
import { authApi } from '../api/endpoints';
import { ADMIN, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { useAuth } from './AuthContext';
import { loadSession, saveSession } from './session';

vi.mock('../api/endpoints', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

function Probe() {
  const { user, login, register, logout } = useAuth();
  return (
    <div>
      <p>{user ? `Hello ${user.name} (${user.role})` : 'Anonymous'}</p>
      <button onClick={() => login('asha@example.com', 'Passw0rd!')}>login</button>
      <button onClick={() => register('Asha Rao', 'asha@example.com', 'Passw0rd!')}>register</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

beforeEach(() => vi.mocked(authApi.login).mockReset());
afterEach(() => vi.unstubAllGlobals());

describe('AuthProvider', () => {
  it('starts anonymous when nothing is stored', () => {
    renderWithProviders(<Probe />);
    expect(screen.getByText('Anonymous')).toBeInTheDocument();
  });

  it('restores a saved session after a reload', () => {
    saveSession({ token: 't', user: ADMIN });
    renderWithProviders(<Probe />);
    expect(screen.getByText('Hello Admin (ADMIN)')).toBeInTheDocument();
  });

  it('ignores corrupt stored data', () => {
    localStorage.setItem('ticketing.session', '{not json');
    renderWithProviders(<Probe />);
    expect(screen.getByText('Anonymous')).toBeInTheDocument();
  });

  it('login stores the session and exposes the user', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'tok', user: USER });
    renderWithProviders(<Probe />);

    await userEvent.click(screen.getByText('login'));

    expect(await screen.findByText('Hello Asha Rao (USER)')).toBeInTheDocument();
    expect(loadSession()?.token).toBe('tok');
  });

  it('register signs the new user in', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok', user: USER });
    renderWithProviders(<Probe />);

    await userEvent.click(screen.getByText('register'));

    expect(await screen.findByText('Hello Asha Rao (USER)')).toBeInTheDocument();
  });

  it('logout clears the stored session', async () => {
    saveSession({ token: 't', user: USER });
    renderWithProviders(<Probe />);

    await userEvent.click(screen.getByText('logout'));

    expect(screen.getByText('Anonymous')).toBeInTheDocument();
    expect(loadSession()).toBeNull();
  });

  it('logs the user out when the API rejects the token (expired session)', async () => {
    saveSession({ token: 'expired', user: USER });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    renderWithProviders(<Probe />);

    await request('GET', '/api/bookings/me').catch(() => undefined);

    expect(await screen.findByText('Anonymous')).toBeInTheDocument();
    expect(loadSession()).toBeNull();
  });
});
