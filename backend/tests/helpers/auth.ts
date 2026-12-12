import bcrypt from 'bcryptjs';
import { Express } from 'express';
import request from 'supertest';
import { User } from '../../src/models/User';

export const PASSWORD = 'Passw0rd!';
export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Admins can't register through the API, so insert one directly and log in. */
export async function adminToken(app: Express): Promise<string> {
  await User.create({
    name: 'Admin',
    email: 'admin@example.com',
    passwordHash: await bcrypt.hash(PASSWORD, 4),
    role: 'ADMIN',
  });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@example.com', password: PASSWORD });
  return res.body.token as string;
}

export async function userToken(app: Express, email = 'user@example.com'): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: PASSWORD });
  return res.body.token as string;
}
