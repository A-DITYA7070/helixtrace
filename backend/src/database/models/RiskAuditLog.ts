/**
 * RiskAuditLog — Strictly append-only compliance audit ledger.
 *
 * Purpose:
 * - Records every triage state change (create / update / soft-delete) as an
 *   immutable event row.
 * - Populated exclusively by DB trigger fn_triage_audit_logger — NOT by
 *   application code directly.
 * - NEVER updated or deleted — no updatedAt, no deletedAt, ever.
 * - cveId is denormalised (intentionally not a FK) so log entries survive
 *   even if the CVE is later removed from the vulnerabilities table.
 *
 * Ownership:
 * - Managed by: vulnerability module (read-only from app layer)
 *
 * Relationships:
 * - Belongs To: Organization (organization_id FK, ON DELETE CASCADE)
 * - cveId references vulnerabilities.cve_id — intentionally NOT enforced as FK.
 *
 * Security Considerations:
 * - Application code must NEVER issue INSERT / UPDATE / DELETE on this table;
 *   all writes go through the DB trigger on vulnerability_triage_states.
 * - justificationComment is NOT NULL at DB level; validate non-empty at the
 *   service layer before every triage write that triggers this log.
 * - actorIdentity must match the authenticated user; the service layer must
 *   never allow caller-supplied identity override.
 * - This table is the authoritative compliance evidence for auditors; treat it
 *   as a sealed, tamper-evident ledger.
 */

export type AuditNewStatus =
  | 'exploitable'
  | 'not_exploitable'
  | 'conditional'
  | 'under_review'
  | 'DELETED'
  | 'RESET';

export interface RiskAuditLog {
  /** App-generated UUIDv4 / ULID. Written by DB trigger via gen_random_uuid(). */
  id: string;

  /** FK → organizations.id. ON DELETE CASCADE. */
  organizationId: string;

  /**
   * Denormalised CVE identifier — intentionally NOT a FK.
   * Preserves this log entry even if the CVE record is later deleted or rejected.
   */
  cveId: string;

  /** NULL only on the very first triage event for this CVE within the org. */
  previousStatus: string | null;

  /** New status after the triage event — includes DELETED and RESET for soft-delete events. */
  newStatus: AuditNewStatus;

  /** Authenticated analyst identity — must match created_by / updated_by on triage_states. */
  actorIdentity: string;

  /**
   * Mandatory compliance sign-off text.
   * NOT NULL at DB level; validated non-empty at application layer.
   * For auto-generated entries (initial triage), populated by the trigger with a default message.
   */
  justificationComment: string;

  /**
   * APPEND-ONLY timestamp.
   * This table has no updatedAt and no deletedAt — ever.
   */
  createdAt: Date;
}

export interface RiskAuditLogWithRelations extends RiskAuditLog {
  organization?: import('./Organization').Organization;
}
