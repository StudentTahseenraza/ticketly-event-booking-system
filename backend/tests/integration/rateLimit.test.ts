import request from 'supertest';
import { createApp } from '../../src/app';
import { NOW } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, closeTestDb } from '../setup/db';

const clock = new TestClock(NOW);

beforeAll(connectTestDb);
afterAll(closeTestDb);

const login = (app: ReturnType<typeof createApp>) =>
  request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'x' });

describe('auth rate limiting', () => {
  it('answers 429 in the standard error shape once the limit is exceeded', async () => {
    const app = createApp({ clock, authRateLimit: { windowMs: 60_000, max: 3 } });

    for (let i = 0; i < 3; i++) expect((await login(app)).status).toBe(401);
    const blocked = await login(app);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
  });

  it('also limits registration attempts', async () => {
    const app = createApp({ clock, authRateLimit: { windowMs: 60_000, max: 2 } });
    const register = () => request(app).post('/api/auth/register').send({});

    await register();
    await register();
    expect((await register()).status).toBe(429);
  });

  it('does not limit other routes', async () => {
    const app = createApp({ clock, authRateLimit: { windowMs: 60_000, max: 1 } });
    await login(app);
    await login(app);

    expect((await request(app).get('/api/health')).status).toBe(200);
  });

  it('is off by default under test, so suites can create many users', async () => {
    const app = createApp({ clock });
    for (let i = 0; i < 10; i++) expect((await login(app)).status).toBe(401);
  });

  it('can be disabled explicitly', async () => {
    const app = createApp({ clock, authRateLimit: false });
    for (let i = 0; i < 5; i++) expect((await login(app)).status).toBe(401);
  });
});
