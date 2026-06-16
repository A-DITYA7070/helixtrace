/**
 * InternalServerError — An unexpected failure the caller cannot resolve.
 *
 * Default: INTERNAL_SERVER_ERROR / 500 Internal Server Error.
 * Throw for genuine server-side faults. The global error handler also wraps any
 * non-AppError (framework, database, or programmer errors) into this type so the
 * client only ever sees a generic, user-safe message — never the underlying detail.
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class InternalServerError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.INTERNAL_SERVER_ERROR,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.INTERNAL_ERROR,
      internalMessage,
      httpStatus: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
