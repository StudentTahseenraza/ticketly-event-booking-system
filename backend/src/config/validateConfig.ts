import type { AppConfig } from './env';

type Checked = Pick<AppConfig, 'nodeEnv' | 'jwtSecret' | 'port' | 'mongoUri'>;

/** Throws one error listing every configuration problem, so the first deploy attempt tells you everything. */
export function validateConfig(config: Checked): void {
  const problems: string[] = [];

  if (!config.jwtSecret) {
    problems.push('JWT_SECRET is not set');
  } else if (config.jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be at least 32 characters');
  } else if (config.nodeEnv === 'production' && config.jwtSecret.startsWith('dev-only')) {
    problems.push('JWT_SECRET is still the dev placeholder; generate a random secret for production');
  }

  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    problems.push('PORT must be a whole number between 1 and 65535');
  }
  if (!config.mongoUri.startsWith('mongodb')) {
    problems.push('MONGO_URI must be a MongoDB connection string (mongodb:// or mongodb+srv://)');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid configuration:\n- ${problems.join('\n- ')}`);
  }
}
