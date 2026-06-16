/**
 * ConflictError — The request conflicts with the current state of a resource.
 *
 * Default: CONFLICT / 409 Conflict.
 * Throw on uniqueness violations, concurrent-update collisions, or duplicate
 * creation attempts (e.g. a repository name already active within an org).
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class ConflictError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.CONFLICT,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.RESOURCE_CONFLICT,
      internalMessage,
      httpStatus: HTTP_STATUS.CONFLICT,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
