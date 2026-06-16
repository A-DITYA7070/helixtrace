/**
 * RoleFeature — Many-to-many junction between roles and features.
 *
 * Purpose:
 * - The permission-assignment table: grants a feature to a role.
 * - Composite PK (roleId, featureId) — no surrogate key.
 *
 * Ownership:
 * - Managed by: permission module
 *
 * Relationships:
 * - Belongs To: Role    (role_id FK, ON DELETE CASCADE)
 * - Belongs To: Feature (feature_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Assignment/removal requires the FEATURE_ASSIGN feature and is audit-logged.
 * - These grants are resolved into a user's access token at login; changes take
 *   effect on the next token issuance/refresh.
 */

export interface RoleFeature {
  /** FK → roles.id. Part of composite PK. ON DELETE CASCADE. */
  roleId: string;

  /** FK → features.id. Part of composite PK. ON DELETE CASCADE. */
  featureId: string;

  assignedAt: Date;

  /** Identity of the administrator who made the grant. */
  assignedBy: string;
}

export interface RoleFeatureWithRelations extends RoleFeature {
  role?:    import('./Role').Role;
  feature?: import('./Feature').Feature;
}
