import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp();
const creds = { name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rd!' };

beforeAll(connectTestDb);
beforeEach(async () => {
  await request(app).post('/api/auth/register').send(creds);
});
afterEach(clearDb);
afterAll(closeTestDb);

describe('POST /api/auth/login', () => {
  it('returns a JWT carrying the user id and role', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: creds.email, password: creds.password });

    expect(res.status).toBe(200);
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    expect(decoded.sub).toBe(res.body.user.id);
    expect(decoded.role).toBe('USER');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('is case-insensitive on email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@EXAMPLE.COM', password: creds.password });
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: creds.email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('gives the same 401 message for an unknown email (no user enumeration)', async () => {
    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email: creds.email, password: 'WrongPass1' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Passw0rd!' });

    expect(unknown.status).toBe(401);
    expect(unknown.body.error.message).toBe(wrongPass.body.error.message);
  });

  it.each([
    ['missing password', { email: creds.email }],
    ['missing email', { password: creds.password }],
    ['invalid email format', { email: 'nope', password: 'x' }],
  ])('rejects %s with 400', async (_l, body) => {
    const res = await request(app).post('/api/auth/login').send(body);
    expect(res.status).toBe(400);
  });
});
