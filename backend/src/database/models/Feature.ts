/**
 * Feature — An application capability (permission).
 *
 * Purpose:
 * - The stable, named unit of authorization checked by RequireFeature()
 *   (e.g. PROJECT_CREATE, SCAN_RUN, USER_CREATE).
 * - Granted to roles via RoleFeature; resolved into the access token at login.
 *
 * Ownership:
 * - Managed by: permission module
 *
 * Relationships:
 * - Has Many: RoleFeature (feature_id FK — role grants)
 *
 * Security Considerations:
 * - `key` is the contract the codebase authorizes against; treat changes as
 *   breaking. Partial unique index on (key) WHERE deleted_at IS NULL keeps active
 *   keys unique.
 * - Feature mutation/assignment requires the corresponding FEATURE_* feature.
 */

export interface Feature {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** Stable capability identifier — e.g. 'SCAN_RUN'. Unique among active rows. */
  key: string;

  description: string | null;

  createdAt: Date;
  createdBy: string;

  /** Auto-refreshed by DB trigger trg_features_updated_at on every UPDATE. */
  updatedAt: Date;
  updatedBy: string;

  /** NULL = Active. Populated timestamp = soft-deleted. */
  deletedAt: Date | null;
}

export interface FeatureWithRelations extends Feature {
  roleFeatures?: import('./RoleFeature').RoleFeature[];
}
