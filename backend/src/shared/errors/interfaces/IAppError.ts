/**
 * IAppError — Application-wide error contract.
 *
 * Purpose:
 * - Defines the common shape every application error exposes, decoupling consumers
 *   (notably the global error handler) from concrete error classes.
 *
 * Responsibilities:
 * - Carry a stable machine-readable `errorCode`, a user-safe `userMessage`, a rich
 *   `internalMessage` for logs, the `httpStatus` to return, the underlying `cause`,
 *   and optional structured `metadata` for diagnostics.
 *
 * Extension guidance:
 * - Do not add client-facing fields here. Client responses are user-safe by design;
 *   anything sensitive belongs in `internalMessage` / `metadata`, which are logged only.
 */
export interface IAppError {
  /** Stable, centralized identifier (see ErrorCodes). Never a free-form string. */
  errorCode: string;
  /** Generic, safe-to-expose message returned to the client. */
  userMessage: string;
  /** Detailed message for internal logs — may contain diagnostic context. Never sent to clients. */
  internalMessage: string;
  /** HTTP status to return (see HTTP_STATUS). */
  httpStatus: number;
  /** Underlying root cause, preserved for internal logging. */
  cause?: unknown;
  /** Structured diagnostic context, preserved for internal logging only. */
  metadata?: Record<string, unknown>;
}
