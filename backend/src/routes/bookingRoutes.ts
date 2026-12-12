import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { authenticate } from '../middleware/authenticate';
import { validateBody } from '../middleware/validate';
import { validateObjectId } from '../middleware/validateObjectId';
import { BookingService } from '../services/BookingService';
import { TokenService } from '../services/TokenService';
import { bookTicketsSchema } from '../validation/bookingSchemas';

/**
 * Mounted at /api. Auth is applied per route (not router.use) so that unknown /api paths
 * still get a 404 instead of a 401.
 */
export function createBookingRouter(service: BookingService, tokens: TokenService): Router {
  const router = Router();
  const controller = new BookingController(service);
  const auth = authenticate(tokens);

  router.post('/events/:id/book', auth, validateObjectId('id'), validateBody(bookTicketsSchema), controller.book);
  router.get('/bookings/me', auth, controller.mine);
  router.post('/bookings/:id/cancel', auth, validateObjectId('id'), controller.cancel);

  return router;
}
