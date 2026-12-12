import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env';
import { Event } from '../models/Event';
import { User } from '../models/User';
import { buildSampleEvents } from './sampleEvents';

export interface SeedOptions {
  adminEmail: string;
  adminPassword: string;
  now: Date;
}

export interface SeedResult {
  adminCreated: boolean;
  adminPromoted: boolean;
  eventsCreated: number;
}

const adminSchema = z.object({
  adminEmail: z.string().trim().toLowerCase().email('ADMIN_EMAIL must be a valid email'),
  adminPassword: z
    .string()
    .min(8, 'ADMIN_PASSWORD must be at least 8 characters')
    .max(72, 'ADMIN_PASSWORD must be at most 72 characters'),
});

/** Creates the admin user and demo events. Safe to run repeatedly. */
export async function seedDatabase(options: SeedOptions): Promise<SeedResult> {
  const parsed = adminSchema.safeParse(options);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const admin = await ensureAdmin(parsed.data.adminEmail, parsed.data.adminPassword);
  const eventsCreated = await insertMissingEvents(options.now);
  await backfillDescriptions(options.now);
  return { ...admin, eventsCreated };
}

async function ensureAdmin(email: string, password: string) {
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === 'ADMIN') return { adminCreated: false, adminPromoted: false };
    existing.role = 'ADMIN'; // the password is deliberately left untouched
    await existing.save();
    return { adminCreated: false, adminPromoted: true };
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await User.create({ name: 'Administrator', email, passwordHash, role: 'ADMIN' });
  return { adminCreated: true, adminPromoted: false };
}

/** Upsert by code with $setOnInsert: existing events (and their seat counts) are never modified. */
async function insertMissingEvents(now: Date): Promise<number> {
  let created = 0;
  for (const { code, ...fields } of buildSampleEvents(now)) {
    const result = await Event.updateOne({ code }, { $setOnInsert: fields }, { upsert: true });
    created += result.upsertedCount;
  }
  return created;
}

/** Gives demo events created before descriptions existed a description (never overwrites one). */
async function backfillDescriptions(now: Date): Promise<void> {
  for (const { code, description } of buildSampleEvents(now)) {
    if (!description) continue;
    await Event.updateOne(
      { code, $or: [{ description: { $exists: false } }, { description: '' }] },
      { $set: { description } },
    );
  }
}
