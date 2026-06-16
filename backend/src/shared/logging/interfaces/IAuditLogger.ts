/**
 * IAuditLogger — Security audit logging contract.
 *
 * Purpose:
 * - Defines the contract for the tamper-evident audit trail, kept strictly
 *   separate from the operational application log.
 *
 * Responsibilities:
 * - Record the four classes of security-relevant events: authentication,
 *   authorization, administrative actions, and generic security events.
 * - Every entry captures who did what, the outcome, and correlation identifiers
 *   so events can be reconstructed end-to-end during an investigation.
 *
 * Usage:
 * - `auditLogger.logAuthenticationEvent({ action: 'LOGIN', actorId, result: 'SUCCESS' })`.
 * - correlationId / requestId are sourced from the request context automatically.
 *
 * Note: audit entries are always recorded regardless of the application log level —
 * they are compliance evidence, not operational debug output.
 */

/** Outcome of an audited action. */
export type AuditResult = 'SUCCESS' | 'FAILURE';

/**
 * Payload describing a single audited event.
 * `eventType` is set by the implementation per method — callers never supply it.
 * correlationId / requestId are injected from context and may be omitted here.
 */
export interface AuditEventPayload {
  /** The action performed — e.g. 'LOGIN', 'LOGOUT', 'GRANT_ROLE', 'DELETE_USER'. */
  action: string;

  /** Identity of the actor performing the action (user id / api key id / 'system'). */
  actorId?: string;

  /** Identity of the entity acted upon, when applicable (e.g. the user being modified). */
  targetId?: string;

  /** Outcome of the action. */
  result: AuditResult;

  /** Structured, non-sensitive context. Never include passwords, tokens, or PII. */
  metadata?: Record<string, unknown>;
}

export interface IAuditLogger {
  logAuthenticationEvent(payload: AuditEventPayload): void;
  logAuthorizationEvent(payload: AuditEventPayload): void;
  logAdministrativeAction(payload: AuditEventPayload): void;
  logSecurityEvent(payload: AuditEventPayload): void;
}
