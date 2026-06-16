/**
 * ILogger — Application logging contract.
 *
 * Purpose:
 * - Provides a reusable, implementation-agnostic logging interface so application
 *   code never couples to a concrete logging library (Pino) or a specific sink.
 *
 * Responsibilities:
 * - Expose the five standard severity levels: trace, debug, info, warn, error.
 * - Carry structured fields (event name + arbitrary metadata) alongside a message
 *   so every line emits machine-readable, SIEM-friendly JSON.
 *
 * Usage:
 * - Resolve a module-scoped logger via `createLogger('auth')` and call
 *   `logger.info('User logged in', { event: LOG_EVENTS.LOGIN_SUCCESS, metadata })`.
 * - correlationId / requestId are injected automatically from the request context;
 *   callers never pass them by hand.
 *
 * Future implementations: File, Console, CloudWatch, ELK, Datadog.
 */

/**
 * Structured fields attached to a single log line.
 * `event`    — a centralized name from LOG_EVENTS (avoid free-form strings).
 * `metadata` — arbitrary structured context; nested under "metadata" in output.
 */
export interface LogFields {
  event?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ILogger {
  trace(message: string, fields?: LogFields): void;
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;

  /**
   * Returns a new logger that permanently binds the given fields (typically
   * `{ module }`) to every line it emits. Used to create per-module loggers.
   */
  child(bindings: Record<string, unknown>): ILogger;
}
