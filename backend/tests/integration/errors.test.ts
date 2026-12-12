import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { errorHandler } from '../../src/middleware/errorHandler';

const app = createApp();

describe('error handling', () => {
  it('answers a malformed JSON body with 400 in the standard shape', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('answers an unknown route with 404 in the standard shape', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects an oversized body with 413', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'x'.repeat(50_000), email: 'a@example.com', password: 'Passw0rd!' });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects operator objects in the login body (NoSQL injection attempt)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: { $gt: '' } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('hides internal details of unexpected errors behind a generic 500', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = express();
    broken.get('/boom', () => {
      throw new Error('secret connection string');
    });
    broken.use(errorHandler);

    const res = await request(broken).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(spy).toHaveBeenCalled(); // still logged server-side
    spy.mockRestore();
  });
});

describe('CORS and security headers', () => {
  it.each(['http://localhost:5173', 'https://app.example.com'])(
    'allows the configured origin %s',
    async (origin) => {
      const res = await request(app).get('/api/health').set('Origin', origin);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    },
  );

  it('does not grant CORS to an unknown origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.org');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sends hardening headers and does not advertise Express', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
