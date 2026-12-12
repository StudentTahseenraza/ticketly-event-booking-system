import mongoose from 'mongoose';
import { env } from '../config/env';
import { seedDatabase } from '../seed/seedDatabase';

async function main(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding');
  }

  await mongoose.connect(env.mongoUri);
  try {
    // Make sure unique indexes exist before inserting.
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    const result = await seedDatabase({ adminEmail, adminPassword, now: new Date() });
    console.log('Seed complete:', result);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
