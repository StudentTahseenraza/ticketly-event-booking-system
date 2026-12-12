import { RequestHandler } from 'express';
import { ZodError, ZodType } from 'zod';
import { ValidationError } from '../errors/AppError';

const formatIssues = (error: ZodError) =>
  error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));

export const validateBody =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) return next(new ValidationError('Validation failed', formatIssues(result.error)));
    req.body = result.data;
    next();
  };

/** Express 5 makes req.query read-only, so the parsed query goes to res.locals.query. */
export const validateQuery =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new ValidationError('Invalid query parameters', formatIssues(result.error)));
    }
    res.locals.query = result.data;
    next();
  };
