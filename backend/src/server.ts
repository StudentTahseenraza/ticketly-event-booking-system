import mongoose from 'mongoose';
import { createApp } from './app';
import { env } from './config/env';
import { validateConfig } from './config/validateConfig';

async function main(): Promise<void> {
  validateConfig(env);
  await mongoose.connect(env.mongoUri);
  // Wait for unique indexes (user email, event code) before accepting traffic.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));

  const server = createApp().listen(env.port, () => console.log(`API listening on :${env.port}`));

  const shutdown = (signal: string): void => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
