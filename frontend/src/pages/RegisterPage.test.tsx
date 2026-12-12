import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { authApi } from '../api/endpoints';
import { USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/endpoints', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

const renderRegister = () =>
  renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<p>Home page</p>} />
    </Routes>,
    { route: '/register' },
  );

async function fill(name: string, email: string, password: string) {
  const user = userEvent.setup();
  if (name) await user.type(screen.getByLabelText('Full name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => {
  vi.mocked(authApi.register).mockReset();
});

describe('RegisterPage', () => {
  it('registers and signs the user in', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ token: 'tok', user: USER });
    renderRegister();

    await fill('Asha Rao', 'asha@example.com', 'Passw0rd!');

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith('Asha Rao', 'asha@example.com', 'Passw0rd!');
  });

  it.each([
    ['a password that is too short', 'Ab1', /at least 8 characters/i],
    ['a password without a digit', 'Passwordonly', /letter and a digit/i],
    ['a password without a letter', '12345678', /letter and a digit/i],
  ])('blocks %s before calling the API', async (_label, password, message) => {
    renderRegister();
    await fill('Asha Rao', 'asha@example.com', password);

    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('blocks a missing name', async () => {
    renderRegister();
    await fill('', 'asha@example.com', 'Passw0rd!');
    expect(screen.getByRole('alert')).toHaveTextContent(/name/i);
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('shows the server error for a duplicate email', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new ApiError(409, 'CONFLICT', 'Email already registered'));
    renderRegister();

    await fill('Asha Rao', 'asha@example.com', 'Passw0rd!');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered');
  });
});
