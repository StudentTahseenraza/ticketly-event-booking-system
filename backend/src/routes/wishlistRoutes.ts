import { Router } from 'express';
import { WishlistController } from '../controllers/WishlistController';
import { authenticate } from '../middleware/authenticate';
import { validateObjectId } from '../middleware/validateObjectId';
import { TokenService } from '../services/TokenService';
import { WishlistService } from '../services/WishlistService';

/** Mounted at /api/wishlist. Every route needs a logged-in user. */
export function createWishlistRouter(service: WishlistService, tokens: TokenService): Router {
  const router = Router();
  const controller = new WishlistController(service);

  router.use(authenticate(tokens));
  router.get('/', controller.list);
  router.put('/:eventId', validateObjectId('eventId'), controller.add);
  router.delete('/:eventId', validateObjectId('eventId'), controller.remove);
  return router;
}
