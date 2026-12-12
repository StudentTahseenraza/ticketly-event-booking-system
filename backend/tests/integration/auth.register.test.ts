import request from 'supertest';
import { createApp } from '../../src/app';
import { User } from '../../src/models/User';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const app = createApp();
const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rd!' };

beforeAll(connectTestDb);
afterEach(clearDb);
afterAll(closeTestDb);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without exposing the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(valid);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: valid.name, email: valid.email, role: 'USER' });
    expect(res.body.user.id).toEqual(expect.any(String));
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const stored = await User.findOne({ email: valid.email }).lean();

    expect(stored?.passwordHash).not.toBe(valid.password);
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('ignores a role sent by the client (no self-service admin)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it('rejects a duplicate email with 409, case-insensitively', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, email: 'ASHA@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ['missing name', { ...valid, name: '' }],
    ['invalid email', { ...valid, email: 'not-an-email' }],
    ['password too short', { ...valid, password: 'Ab1' }],
    ['password without a digit', { ...valid, password: 'Passwordonly' }],
    ['password without a letter', { ...valid, password: '12345678' }],
    ['no body fields', {}],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await User.countDocuments()).toBe(0);
  });
});
