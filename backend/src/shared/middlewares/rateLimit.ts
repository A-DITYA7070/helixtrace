/**
 * rateLimit.ts — Rate limiters for sensitive auth endpoints.
 *
 * Protects login / password-reset against brute force, credential stuffing, and
 * password spraying. Exceeding the limit returns the standard error envelope.
 */
import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { getCorrelationId } from '../logging/correlation';
import { createLogger } from '../logging/logger';
import { LOG_EVENTS } from '../logging/constants/LOG_EVENTS';

const log = createLogger('rate-limit');

function envInt(key: string, fallback: number): number {
  const raw = process.env[key];
  const parsed = raw ? parseInt(raw, 10) : NaN;
  return Number.isNaN(parsed) ? fallback : parsed;
}

function tooManyRequests(req: Request, res: Response): void {
  const correlationId = getCorrelationId() ?? 'unknown';
  log.warn('Rate limit exceeded', {
    event: LOG_EVENTS.RATE_LIMIT_TRIGGERED,
    metadata: { path: req.path, ip: req.ip },
  });
  res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
    success: false,
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
      correlationId,
    },
  });
}

/** Strict limiter for login and other credential-checking endpoints. */
export const loginRateLimiter = rateLimit({
  windowMs: envInt('RATE_LIMIT_LOGIN_WINDOW_MS', 15 * 60 * 1000),
  limit: envInt('RATE_LIMIT_LOGIN_MAX', 10),
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyRequests,
});

/** Looser limiter suitable for general write endpoints if needed. */
export const sensitiveActionRateLimiter = rateLimit({
  windowMs: envInt('RATE_LIMIT_SENSITIVE_WINDOW_MS', 60 * 60 * 1000),
  limit: envInt('RATE_LIMIT_SENSITIVE_MAX', 30),
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooManyRequests,
});
