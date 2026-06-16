/**
 * AuthenticationError — The caller's identity could not be verified.
 *
 * Default: AUTHENTICATION_ERROR / 401 Unauthorized.
 * Throw on missing/invalid credentials or tokens. The user message stays
 * deliberately generic to avoid leaking whether an account exists.
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class AuthenticationError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.AUTHENTICATION_ERROR,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.INVALID_CREDENTIALS,
      internalMessage,
      httpStatus: HTTP_STATUS.UNAUTHORIZED,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
