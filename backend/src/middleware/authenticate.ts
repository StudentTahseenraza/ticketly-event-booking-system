import { Request, RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { Role } from '../models/User';
import { TokenService } from '../services/TokenService';

export interface AuthUser {
  id: string;
  role: Role;
}
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/** Verifies the Bearer token and attaches { id, role } to req.user. */
export const authenticate =
  (tokens: TokenService): RequestHandler =>
  (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing or malformed Authorization header'));
    }
    try {
      const payload = tokens.verify(header.slice('Bearer '.length).trim());
      (req as AuthenticatedRequest).user = { id: payload.sub, role: payload.role };
      next();
    } catch (err) {
      next(err);
    }
  };
