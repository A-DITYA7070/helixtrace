/**
 * asyncHandler.ts — Wrap async Express handlers so rejected promises reach the
 * global error handler. Express 4 does not catch async throws on its own.
 */
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
