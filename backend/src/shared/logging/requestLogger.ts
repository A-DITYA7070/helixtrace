/**
 * requestLogger.ts — Express request logging middleware.
 *
 * Purpose:
 * - Establishes the correlation context for each inbound request and logs its
 *   lifecycle (start + completion) in a structured, traceable form.
 *
 * Responsibilities:
 * - Adopt an inbound x-correlation-id / x-request-id when present, otherwise mint
 *   fresh identifiers, and echo both back on the response headers.
 * - Bind those identifiers to the AsyncLocalStorage context so every downstream
 *   log line (and the audit log) is automatically correlated.
 * - Log: request start, request completion, HTTP method, URL (path only), response
 *   status, and duration.
 *
 * Never logs: passwords, tokens, secrets, session identifiers, PII, request bodies,
 * headers, or query strings (which can carry tokens/PII).
 */

import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { LOG_EVENTS } from './constants/LOG_EVENTS';
import { createLogger } from './logger';
import {
  runWithCorrelation,
  generateCorrelationId,
  generateRequestId,
} from './correlation';

const log = createLogger('http');

const CORRELATION_HEADER = 'x-correlation-id';
const REQUEST_HEADER = 'x-request-id';

function headerValue(req: Request, name: string): string | undefined {
  const raw = req.headers[name];
  return Array.isArray(raw) ? raw[0] : raw;
}

export function requestLogger(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const correlationId = headerValue(req, CORRELATION_HEADER) ?? generateCorrelationId();
    const requestId = headerValue(req, REQUEST_HEADER) ?? generateRequestId();

    res.setHeader(CORRELATION_HEADER, correlationId);
    res.setHeader(REQUEST_HEADER, requestId);

    // Strip the query string — it may contain tokens or PII.
    const url = req.originalUrl.split('?')[0];
    const method = req.method;

    runWithCorrelation({ correlationId, requestId }, () => {
      const startedAt = process.hrtime.bigint();

      log.info('Request received', {
        event: LOG_EVENTS.REQUEST_STARTED,
        metadata: { method, url },
      });

      // The 'finish' event fires from the response stream's async context, where
      // the AsyncLocalStorage store is not guaranteed to propagate. Re-establish
      // it explicitly so the completion line stays correlated.
      res.on('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
        runWithCorrelation({ correlationId, requestId }, () => {
          log.info('Request completed', {
            event: LOG_EVENTS.REQUEST_COMPLETED,
            metadata: {
              method,
              url,
              statusCode: res.statusCode,
              durationMs: Math.round(durationMs * 1000) / 1000,
            },
          });
        });
      });

      next();
    });
  };
}
