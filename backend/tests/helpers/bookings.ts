import { Express } from 'express';
import request from 'supertest';
import { bearer } from './auth';

export const bookReq = (app: Express, token: string, eventId: string, body: object) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body);

export const cancelReq = (app: Express, token: string, bookingId: string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

export const myBookingsReq = (app: Express, token: string) =>
  request(app).get('/api/bookings/me').set(bearer(token));
