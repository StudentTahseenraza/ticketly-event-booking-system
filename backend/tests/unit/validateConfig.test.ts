import { validateConfig } from '../../src/config/validateConfig';

const good = {
  nodeEnv: 'development',
  jwtSecret: 'a'.repeat(32),
  port: 4000,
  mongoUri: 'mongodb://localhost:27017/ticketing',
};
const DEV_PLACEHOLDER = 'dev-only-secret-do-not-use-in-production-0123456789';

describe('validateConfig', () => {
  it('accepts a valid configuration', () => {
    expect(() => validateConfig(good)).not.toThrow();
  });

  it('rejects a missing JWT secret', () => {
    expect(() => validateConfig({ ...good, jwtSecret: '' })).toThrow(/JWT_SECRET/);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(() => validateConfig({ ...good, jwtSecret: 'short' })).toThrow(/32 characters/);
  });

  it('allows the dev placeholder outside production', () => {
    expect(() => validateConfig({ ...good, jwtSecret: DEV_PLACEHOLDER })).not.toThrow();
  });

  it('rejects the dev placeholder in production', () => {
    expect(() =>
      validateConfig({ ...good, nodeEnv: 'production', jwtSecret: DEV_PLACEHOLDER }),
    ).toThrow(/placeholder/);
  });

  it.each([0, 70000, NaN, 1.5])('rejects the invalid port %p', (port) => {
    expect(() => validateConfig({ ...good, port })).toThrow(/PORT/);
  });

  it('rejects a MONGO_URI that is not a MongoDB connection string', () => {
    expect(() => validateConfig({ ...good, mongoUri: 'http://localhost' })).toThrow(/MONGO_URI/);
  });

  it('reports every problem at once', () => {
    expect(() => validateConfig({ ...good, jwtSecret: '', port: 0 })).toThrow(
      /JWT_SECRET[\s\S]*PORT/,
    );
  });
});
