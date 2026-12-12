import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate, AuthenticatedRequest } from '../../src/middleware/authenticate';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { errorHandler } from '../../src/middleware/errorHandler';
import { TokenService } from '../../src/services/TokenService';

const tokens = new TokenService();
const app = express();
app.get('/protected', authenticate(tokens), (req, res) => {
  res.json({ user: (req as AuthenticatedRequest).user });
});
app.get('/admin-only', authenticate(tokens), requireAdmin, (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);

const userToken = tokens.sign({ id: 'u1', role: 'USER' });
const adminToken = tokens.sign({ id: 'a1', role: 'ADMIN' });

describe('authenticate', () => {
  it('rejects a request with no Authorization header', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
  });

  it('rejects a header that is not a Bearer token', async () => {
    const res = await request(app).get('/protected').set('Authorization', `Token ${userToken}`);
    expect(res.status).toBe(401);
  });

  it('rejects a garbage token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const forged = jwt.sign({ role: 'ADMIN' }, 'other-secret', { subject: 'a1' });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET as string, {
      subject: 'u1',
      expiresIn: -10,
    });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('accepts a valid token and exposes id and role on the request', async () => {
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'u1', role: 'USER' });
  });
});

describe('requireAdmin', () => {
  it('returns 403 for a normal user', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('returns 401 (not 403) when there is no token at all', async () => {
    const res = await request(app).get('/admin-only');
    expect(res.status).toBe(401);
  });
});
