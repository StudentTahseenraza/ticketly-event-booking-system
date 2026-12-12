import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { authApi } from '../api/endpoints';
import { loadSession } from '../auth/session';
import { USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { LoginPage } from './LoginPage';

vi.mock('../api/endpoints', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

const renderLogin = () =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>Home page</p>} />
    </Routes>,
    { route: '/login' },
  );

beforeEach(() => vi.mocked(authApi.login).mockReset());

describe('LoginPage', () => {
  it('signs in and moves on to the home page', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'tok', user: USER });
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Passw0rd!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith('asha@example.com', 'Passw0rd!');
    expect(loadSession()?.token).toBe('tok');
  });

  it('shows the server message for wrong credentials and stays on the page', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'UNAUTHORIZED', 'Invalid email or password'));
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('does not call the API when a field is empty', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/enter your email and password/i);
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('links to the registration page', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });
});
