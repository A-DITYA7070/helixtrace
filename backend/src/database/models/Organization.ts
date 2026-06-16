/**
 * Organization — Root tenant isolation boundary.
 *
 * Purpose:
 * - Provides the top-level isolation unit for all tenant-scoped data.
 * - V1 Community: single row with id = "default-community-tenant".
 * - V3 SaaS: one row per paying customer; RLS enforced on all child tables.
 *
 * Ownership:
 * - Managed by: workspace module
 *
 * Relationships:
 * - Has Many: Repository               (organization_id FK, ON DELETE CASCADE)
 * - Has Many: GeneratedReport          (organization_id FK, ON DELETE CASCADE)
 * - Has Many: VulnerabilityTriageState (organization_id FK, ON DELETE CASCADE)
 * - Has Many: RiskAuditLog             (organization_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Root boundary for all multi-tenant data isolation.
 * - Partial unique index on (name) WHERE deleted_at IS NULL prevents soft-delete name collision.
 * - V3: RLS policies enforce tenant separation at DB level via current_setting('app.organization_id').
 * - Soft-delete (deleted_at) preserves full audit trail on org deactivation; never hard-delete.
 */
export interface Organization {
  /** App-generated UUIDv4 / ULID. Never DB-generated. */
  id: string;

  /** Display name. Default: 'default-community-tenant' for V1 single-user mode. */
  name: string;

  createdAt: Date;
  createdBy: string;

  /** Auto-refreshed by DB trigger trg_organizations_updated_at on every UPDATE. */
  updatedAt: Date;
  updatedBy: string;

  /** NULL = Active. Populated timestamp = soft-deleted. */
  deletedAt: Date | null;
}

export interface OrganizationWithRelations extends Organization {
  repositories?:   import('./Repository').Repository[];
  generatedReports?: import('./GeneratedReport').GeneratedReport[];
  triageStates?:   import('./VulnerabilityTriageState').VulnerabilityTriageState[];
  riskAuditLogs?:  import('./RiskAuditLog').RiskAuditLog[];
}
