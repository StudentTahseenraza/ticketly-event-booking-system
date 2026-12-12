import { Router } from 'express';
import { AdminController } from '../controllers/AdminController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateObjectId } from '../middleware/validateObjectId';
import { AdminService } from '../services/AdminService';
import { TokenService } from '../services/TokenService';

/** Mounted at /api/admin. Administrators only. */
export function createAdminRouter(service: AdminService, tokens: TokenService): Router {
  const router = Router();
  const controller = new AdminController(service);

  router.use(authenticate(tokens), requireAdmin);
  router.get('/stats', controller.stats);
  router.get('/events/:id/bookings', validateObjectId('id'), controller.eventBookings);
  return router;
}
