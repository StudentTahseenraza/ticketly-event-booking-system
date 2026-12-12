import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../../src/app';
import { CATEGORIES, Event } from '../../src/models/Event';
import { User } from '../../src/models/User';
import { seedDatabase } from '../../src/seed/seedDatabase';
import { NOW } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';
import { connectTestDb, clearDb, closeTestDb } from '../setup/db';

const options = { adminEmail: 'Admin@Example.com', adminPassword: 'AdminPass1', now: NOW };

beforeAll(connectTestDb);
afterEach(clearDb);
afterAll(closeTestDb);

describe('seedDatabase', () => {
  it('creates an admin with a bcrypt-hashed password and a normalised email', async () => {
    const result = await seedDatabase(options);

    expect(result.adminCreated).toBe(true);
    const admin = await User.findOne({ email: 'admin@example.com' });
    expect(admin?.role).toBe('ADMIN');
    expect(admin?.passwordHash).not.toBe('AdminPass1');
    expect(await bcrypt.compare('AdminPass1', admin!.passwordHash)).toBe(true);
  });

  it('produces an admin who can log in through the API', async () => {
    await seedDatabase(options);
    const app = createApp({ clock: new TestClock(NOW) });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass1' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('creates only upcoming sample events covering every main category', async () => {
    const result = await seedDatabase(options);
    const events = await Event.find().lean();

    expect(result.eventsCreated).toBe(events.length);
    expect(events.length).toBeGreaterThanOrEqual(6);
    expect(events.every((e) => e.startsAt.getTime() > NOW.getTime())).toBe(true);
    const categories = new Set(events.map((e) => e.category));
    for (const c of CATEGORIES.filter((c) => c !== 'other')) expect(categories).toContain(c);
  });

  it('includes one sold-out event so the disabled Book button can be demonstrated', async () => {
    await seedDatabase(options);
    expect(await Event.countDocuments({ seatsAvailable: 0 })).toBe(1);
  });

  it('gives every demo event a description', async () => {
    await seedDatabase(options);
    expect(await Event.countDocuments({ description: '' })).toBe(0);
  });

  it('backfills a missing description on an older demo event without touching others', async () => {
    await seedDatabase(options);
    await Event.updateOne({ code: 'DEMO-ROCK-01' }, { description: '' });
    await Event.updateOne({ code: 'DEMO-JAZZ-01' }, { description: 'Custom text' });

    await seedDatabase(options);

    expect((await Event.findOne({ code: 'DEMO-ROCK-01' }))?.description).not.toBe('');
    expect((await Event.findOne({ code: 'DEMO-JAZZ-01' }))?.description).toBe('Custom text');
  });

  it('is idempotent: a second run creates nothing new', async () => {
    await seedDatabase(options);
    const second = await seedDatabase(options);

    expect(second).toEqual({ adminCreated: false, adminPromoted: false, eventsCreated: 0 });
    expect(await User.countDocuments({ role: 'ADMIN' })).toBe(1);
  });

  it('does not reset the seats of an existing sample event on re-run', async () => {
    await seedDatabase(options);
    await Event.updateOne({ code: 'DEMO-ROCK-01' }, { seatsAvailable: 3 });

    await seedDatabase(options);

    expect((await Event.findOne({ code: 'DEMO-ROCK-01' }))?.seatsAvailable).toBe(3);
  });

  it('promotes an existing normal user with that email without touching the password', async () => {
    const hash = await bcrypt.hash('OriginalPass1', 4);
    await User.create({ name: 'Existing', email: 'admin@example.com', passwordHash: hash, role: 'USER' });

    const result = await seedDatabase(options);

    expect(result).toMatchObject({ adminCreated: false, adminPromoted: true });
    const admin = await User.findOne({ email: 'admin@example.com' });
    expect(admin?.role).toBe('ADMIN');
    expect(admin?.passwordHash).toBe(hash);
  });

  it.each([
    ['a weak password', { ...options, adminPassword: 'short' }],
    ['an invalid email', { ...options, adminEmail: 'not-an-email' }],
  ])('refuses %s and creates nothing', async (_label, bad) => {
    await expect(seedDatabase(bad)).rejects.toThrow();
    expect(await User.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(0);
  });
});
