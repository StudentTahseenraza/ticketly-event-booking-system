import { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { TooManyRequestsError } from '../errors/AppError';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
}

/** Per-IP limiter whose rejections use the API's standard error shape. */
export const createRateLimiter = ({ windowMs, max }: RateLimitOptions): RequestHandler =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7', // RateLimit-* response headers
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new TooManyRequestsError()),
  });
