/**
 * NotFoundError — The requested resource does not exist (or is not visible).
 *
 * Default: NOT_FOUND / 404 Not Found.
 * Throw when a lookup yields nothing. Prefer 404 over 403 where leaking existence
 * would itself be a disclosure risk.
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class NotFoundError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.NOT_FOUND,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.RESOURCE_NOT_FOUND,
      internalMessage,
      httpStatus: HTTP_STATUS.NOT_FOUND,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
