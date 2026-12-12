import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Forwards rejected promises to Express error middleware (works on Express 4 and 5). */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };
