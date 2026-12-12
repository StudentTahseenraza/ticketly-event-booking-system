import dotenv from 'dotenv';

dotenv.config(); // does not override variables that are already set (e.g. by tests)

const list = (value: string): string[] =>
  value.split(',').map((s) => s.trim()).filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/ticketing',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 10),
  /** Comma-separated list, e.g. "http://localhost:5173,https://my-app.vercel.app" */
  corsOrigins: list(process.env.CORS_ORIGIN ?? 'http://localhost:5173'),
  /** Number of reverse proxies in front of the API (1 on Render/Railway, 0 locally). */
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
};
export type AppConfig = typeof env;
