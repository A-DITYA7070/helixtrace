/**
 * errorHandler.ts — Global Express error-handling middleware.
 *
 * Purpose:
 * - The single, centralized terminus for every error in the request pipeline.
 *
 * Responsibilities:
 * - Type-based handling: pass AppErrors through; map known framework errors
 *   (e.g. malformed JSON body) to the right AppError; wrap everything else as a
 *   generic InternalServerError so unexpected/framework/database detail never leaks.
 * - Log the full internal picture (stack, root cause, internal message, metadata)
 *   under the active correlation ID, at a verbosity set by ERROR_DETAIL_LEVEL.
 * - Return a user-safe response carrying only { code, message, correlationId }.
 *
 * Extension guidance:
 * - To translate a new framework/library error, add a branch to `toAppError`.
 * - Register LAST in the Express stack: `app.use(errorHandler())`.
 *
 * Security: never returns stack traces, SQL errors, framework errors, file paths,
 * or source information to clients.
 */
import type { ErrorRequestHandler, Request, Response, NextFunction } from 'express';
import { AppError } from './AppError';
import { InternalServerError } from './InternalServerError';
import { ValidationError } from './ValidationError';
import { errorConfig, type ErrorDetailLevel } from './error.config';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import type { ErrorResponse } from '../types/ErrorResponse';
import { createLogger } from '../logging/logger';
import { getCorrelationId } from '../logging/correlation';

const log = createLogger('error');

/** body-parser raises a SyntaxError carrying a `body` property on malformed JSON. */
function isBodyParseError(err: unknown): boolean {
  return err instanceof SyntaxError && Object.prototype.hasOwnProperty.call(err, 'body');
}

/** Normalize any thrown value into an AppError, flagging whether it was unexpected. */
function toAppError(err: unknown): { error: AppError; unexpected: boolean } {
  if (err instanceof AppError) {
    return { error: err, unexpected: false };
  }
  if (isBodyParseError(err)) {
    return {
      error: new ValidationError('Request body could not be parsed.', { cause: err }),
      unexpected: false,
    };
  }
  const message = err instanceof Error ? err.message : `Non-Error value thrown: ${String(err)}`;
  return { error: new InternalServerError(message, { cause: err }), unexpected: true };
}

/** Serialize a root cause for logs; depth/detail scale with the configured level. */
function serializeCause(cause: unknown, level: ErrorDetailLevel, depth = 0): unknown {
  if (cause === undefined || cause === null || depth > 5) return undefined;
  if (cause instanceof Error) {
    const out: Record<string, unknown> = { name: cause.name, message: cause.message };
    if (level !== 'minimal') out.stack = cause.stack;
    // Error.cause is only declared in the ES2022 lib — read it lib-agnostically.
    const nested = (cause as { cause?: unknown }).cause;
    if (level === 'verbose' && nested !== undefined) {
      out.cause = serializeCause(nested, level, depth + 1);
    }
    return out;
  }
  return level === 'minimal' ? String(cause) : cause;
}

function logInternal(
  error: AppError,
  unexpected: boolean,
  req: Request,
  level: ErrorDetailLevel,
): void {
  // Always preserved (per spec): stack, root cause, internal message, metadata.
  const metadata: Record<string, unknown> = {
    errorCode: error.errorCode,
    httpStatus: error.httpStatus,
    internalMessage: error.internalMessage,
    stack: error.stack,
    cause: serializeCause(error.cause, level),
    errorMetadata: error.metadata,
    unexpected,
  };

  if (level !== 'minimal') {
    // originalUrl minus query string — query may carry tokens/PII.
    metadata.request = { method: req.method, url: req.originalUrl.split('?')[0] };
  }

  const fields = { event: 'ERROR_HANDLED', metadata };

  // Server faults and unexpected errors are logged at error; handled 4xx at warn.
  if (unexpected || error.httpStatus >= HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    log.error(error.userMessage, fields);
  } else {
    log.warn(error.userMessage, fields);
  }
}

export function errorHandler(): ErrorRequestHandler {
  return (err: unknown, req: Request, res: Response, next: NextFunction): void => {
    const correlationId = getCorrelationId() ?? 'unknown';
    const { error, unexpected } = toAppError(err);

    logInternal(error, unexpected, req, errorConfig.detailLevel);

    // If the response has already begun streaming, defer to Express' default handler.
    if (res.headersSent) {
      next(err);
      return;
    }

    const body: ErrorResponse = {
      success: false,
      statusCode: error.httpStatus,
      error: {
        code: error.errorCode,
        message: error.userMessage,
        correlationId,
      },
    };

    res.status(error.httpStatus).json(body);
  };
}
