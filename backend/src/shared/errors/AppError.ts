/**
 * AppError — Base class for all application errors.
 *
 * Purpose:
 * - The single root of the error hierarchy. Every error thrown deliberately by
 *   application code must be an AppError (or subclass), never a plain Error.
 *
 * Responsibilities:
 * - Extend native Error and implement IAppError.
 * - Preserve the stack trace and the root cause.
 * - Carry a centralized error code, a user-safe message, an internal message,
 *   an HTTP status, and optional diagnostic metadata.
 *
 * Extension guidance:
 * - Subclass for each semantic error category (validation, auth, etc.), supplying a
 *   default error code, HTTP status, and user message. See ValidationError for the
 *   canonical pattern. Pass `AppErrorOptions` through to allow per-throw overrides.
 */
import type { IAppError } from './interfaces/IAppError';

/** Per-throw overrides shared by every concrete error subclass. */
export interface AppErrorOptions {
  /** Underlying root cause — preserved in logs. */
  cause?: unknown;
  /** Structured diagnostic context — preserved in logs. */
  metadata?: Record<string, unknown>;
  /** Override the subclass default user-facing message (must stay user-safe). */
  userMessage?: string;
}

/** Full constructor parameters for the base class. */
export type AppErrorParams = IAppError;

export class AppError extends Error implements IAppError {
  readonly errorCode: string;
  readonly userMessage: string;
  readonly internalMessage: string;
  readonly httpStatus: number;
  override readonly cause?: unknown;
  readonly metadata?: Record<string, unknown>;

  constructor(params: AppErrorParams) {
    super(params.internalMessage);

    // Use the concrete subclass name (e.g. "ValidationError") in stacks and logs.
    this.name = new.target.name;
    this.errorCode = params.errorCode;
    this.userMessage = params.userMessage;
    this.internalMessage = params.internalMessage;
    this.httpStatus = params.httpStatus;
    this.cause = params.cause;
    this.metadata = params.metadata;

    // Restore the prototype chain so `instanceof` works even when compiled to ES5.
    Object.setPrototypeOf(this, new.target.prototype);

    // Preserve a clean stack trace pointing at the throw site, not this constructor.
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, new.target);
    }
  }
}
