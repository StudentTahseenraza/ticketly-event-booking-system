import { RequestHandler, Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { validateBody } from '../middleware/validate';
import { AuthService } from '../services/AuthService';
import { loginSchema, registerSchema } from '../validation/authSchemas';

export function createAuthRouter(authService: AuthService, limiter?: RequestHandler): Router {
  const router = Router();
  const controller = new AuthController(authService);

  if (limiter) router.use(limiter); // runs before validation, so bad requests count too
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  return router;
}
