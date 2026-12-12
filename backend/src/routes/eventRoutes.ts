import { Router } from 'express';
import { EventController } from '../controllers/EventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateBody, validateQuery } from '../middleware/validate';
import { validateObjectId } from '../middleware/validateObjectId';
import { EventService } from '../services/EventService';
import { TokenService } from '../services/TokenService';
import {
  addSeatsSchema,
  createEventSchema,
  searchQuerySchema,
  updateEventSchema,
} from '../validation/eventSchemas';

export function createEventRouter(eventService: EventService, tokens: TokenService): Router {
  const router = Router();
  const controller = new EventController(eventService);

  router.use(authenticate(tokens)); // every events route needs a logged-in user

  router.get('/search', validateQuery(searchQuerySchema), controller.search); // must stay before /:id
  router.get('/', controller.list);
  router.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
  router.put('/:id', requireAdmin, validateObjectId('id'), validateBody(updateEventSchema), controller.update);
  router.delete('/:id', requireAdmin, validateObjectId('id'), controller.remove);
  router.post('/:id/add-seats', requireAdmin, validateObjectId('id'), validateBody(addSeatsSchema), controller.addSeats);

  return router;
}
