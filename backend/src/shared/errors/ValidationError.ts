/**
 * ValidationError — Request data failed validation.
 *
 * Default: VALIDATION_ERROR / 400 Bad Request.
 * Throw from validators / services when input is malformed or fails business rules.
 * Attach field-level detail via `metadata` for internal logging (kept off the client).
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class ValidationError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.VALIDATION_ERROR,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.VALIDATION_FAILED,
      internalMessage,
      httpStatus: HTTP_STATUS.BAD_REQUEST,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
