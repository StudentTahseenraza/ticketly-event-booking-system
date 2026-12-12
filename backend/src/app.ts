import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Clock, SystemClock } from './clock/Clock';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createRateLimiter, RateLimitOptions } from './middleware/rateLimiter';
import { BookingRepository } from './repositories/BookingRepository';
import { EventRepository } from './repositories/EventRepository';
import { UserRepository } from './repositories/UserRepository';
import { WishlistRepository } from './repositories/WishlistRepository';
import { createAdminRouter } from './routes/adminRoutes';
import { createAuthRouter } from './routes/authRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { createWishlistRouter } from './routes/wishlistRoutes';
import { AdminService } from './services/AdminService';
import { AuthService } from './services/AuthService';
import { BookingService } from './services/BookingService';
import { EventService } from './services/EventService';
import { TokenService } from './services/TokenService';
import { WishlistService } from './services/WishlistService';

export interface AppDependencies {
  clock?: Clock;
  /** Limit for /api/auth/*. Pass false to disable. Defaults: 50 per 15 min per IP (off under test). */
  authRateLimit?: RateLimitOptions | false;
}

const DEFAULT_AUTH_LIMIT: RateLimitOptions | false =
  env.nodeEnv === 'test' ? false : { windowMs: 15 * 60 * 1000, max: 50 };

/** Composition root: builds every dependency once and wires them together. */
export function createApp({
  clock = new SystemClock(),
  authRateLimit = DEFAULT_AUTH_LIMIT,
}: AppDependencies = {}): Express {
  const app = express();
  if (env.trustProxy > 0) app.set('trust proxy', env.trustProxy); // correct client IPs behind a proxy
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json({ limit: '10kb' })); // every legitimate payload here is tiny

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const tokenService = new TokenService();
  const eventRepository = new EventRepository();
  const bookingRepository = new BookingRepository();

  const userRepository = new UserRepository();

  const authService = new AuthService(userRepository, tokenService);
  const eventService = new EventService(eventRepository, clock, bookingRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository, clock);
  const wishlistService = new WishlistService(new WishlistRepository(), eventRepository, clock);
  const adminService = new AdminService(bookingRepository, eventRepository, userRepository, clock);
  const authLimiter = authRateLimit ? createRateLimiter(authRateLimit) : undefined;

  app.use('/api/auth', createAuthRouter(authService, authLimiter));
  app.use('/api/events', createEventRouter(eventService, tokenService));
  app.use('/api/wishlist', createWishlistRouter(wishlistService, tokenService));
  app.use('/api/admin', createAdminRouter(adminService, tokenService));
  app.use('/api', createBookingRouter(bookingService, tokenService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
