/**
 * AuthorizationError — The caller is authenticated but not permitted.
 *
 * Default: AUTHORIZATION_ERROR / 403 Forbidden.
 * Throw when an identified user lacks the role/permission for the requested action.
 */
import { AppError, type AppErrorOptions } from './AppError';
import { ErrorCodes } from './ErrorCodes';
import { HTTP_STATUS } from '../constants/HTTP_STATUS';
import { ERROR_MESSAGES } from '../constants/ERROR_MESSAGES';

export class AuthorizationError extends AppError {
  constructor(internalMessage: string, options?: AppErrorOptions) {
    super({
      errorCode: ErrorCodes.AUTHORIZATION_ERROR,
      userMessage: options?.userMessage ?? ERROR_MESSAGES.ACCESS_DENIED,
      internalMessage,
      httpStatus: HTTP_STATUS.FORBIDDEN,
      cause: options?.cause,
      metadata: options?.metadata,
    });
  }
}
