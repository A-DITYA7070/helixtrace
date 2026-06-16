/**
 * Role — A named bundle of features (permissions).
 *
 * Purpose:
 * - Groups feature grants for assignment to users (RBAC).
 * - System roles (SUPER_ADMIN, TENANT_ADMIN, USER, AUDITOR) are seeded with
 *   isSystem = true and must not be deleted.
 *
 * Ownership:
 * - Managed by: role module
 *
 * Relationships:
 * - Belongs To: Organization (organization_id FK, ON DELETE CASCADE)
 * - Has Many:   UserRole     (role_id FK — user assignments)
 * - Has Many:   RoleFeature  (role_id FK — feature grants)
 *
 * Security Considerations:
 * - Partial unique index on (organization_id, name) WHERE deleted_at IS NULL
 *   prevents duplicate active role names per organization.
 * - isSystem roles are deletion-protected at the service layer.
 * - Role mutation/assignment requires the corresponding ROLE_* feature.
 */

export interface Role {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → organizations.id. Defaults to 'default-community-tenant' for V1. */
  organizationId: string;

  /** Role name — e.g. SUPER_ADMIN. Unique among active rows within an organization. */
  name: string;

  description: string | null;

  /** TRUE for seeded system roles; blocks deletion. */
  isSystem: boolean;

  createdAt: Date;
  createdBy: string;

  /** Auto-refreshed by DB trigger trg_roles_updated_at on every UPDATE. */
  updatedAt: Date;
  updatedBy: string;

  /** NULL = Active. Populated timestamp = soft-deleted. */
  deletedAt: Date | null;
}

export interface RoleWithRelations extends Role {
  organization?: import('./Organization').Organization;
  userRoles?:    import('./UserRole').UserRole[];
  roleFeatures?: import('./RoleFeature').RoleFeature[];
}
