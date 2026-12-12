import { RequestHandler } from 'express';
import { NotFoundError } from '../errors/AppError';

const OBJECT_ID = /^[a-f\d]{24}$/i;

/** A malformed id can never match a document, so answer 404 instead of letting Mongoose throw a cast error. */
export const validateObjectId =
  (param = 'id'): RequestHandler =>
  (req, _res, next) => {
    if (!OBJECT_ID.test(String(req.params[param]))) return next(new NotFoundError('Resource not found'));
    next();
  };
