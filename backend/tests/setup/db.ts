import mongoose from 'mongoose';

/** Connects to the dedicated test database and makes sure all indexes exist. */
export async function connectTestDb(): Promise<void> {
  const uri = process.env.MONGO_URI as string;
  if (!uri.endsWith('_test')) {
    throw new Error('Refusing to run tests against a non-test database');
  }
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

/** Empties every collection (indexes are kept). */
export async function clearDb(): Promise<void> {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
}

export async function closeTestDb(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
