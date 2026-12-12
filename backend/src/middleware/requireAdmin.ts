import { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { AuthenticatedRequest } from './authenticate';

/** Must run after authenticate. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  const user = (req as AuthenticatedRequest).user;
  if (!user) return next(new UnauthorizedError());
  if (user.role !== 'ADMIN') return next(new ForbiddenError('Admin access required'));
  next();
};
