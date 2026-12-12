import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { saveSession } from '../auth/session';
import { ADMIN, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { ProtectedRoute } from './ProtectedRoute';

const routes = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route path="/" element={<p>Home page</p>} />
    <Route path="/secret" element={<ProtectedRoute><p>Secret page</p></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute adminOnly><p>Admin page</p></ProtectedRoute>} />
  </Routes>
);

describe('ProtectedRoute', () => {
  it('sends anonymous visitors to the login page', async () => {
    renderWithProviders(routes, { route: '/secret' });
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('lets a signed-in user through', () => {
    saveSession({ token: 't', user: USER });
    renderWithProviders(routes, { route: '/secret' });
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });

  it('keeps normal users out of admin routes', async () => {
    saveSession({ token: 't', user: USER });
    renderWithProviders(routes, { route: '/admin' });
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin routes', () => {
    saveSession({ token: 't', user: ADMIN });
    renderWithProviders(routes, { route: '/admin' });
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });
});
