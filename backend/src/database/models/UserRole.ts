/**
 * UserRole — Many-to-many junction between users and roles.
 *
 * Purpose:
 * - Assigns roles to users. A user may hold multiple roles.
 * - Composite PK (userId, roleId) — no surrogate key.
 *
 * Ownership:
 * - Managed by: role module
 *
 * Relationships:
 * - Belongs To: User (user_id FK, ON DELETE CASCADE)
 * - Belongs To: Role (role_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Assignment/removal requires the ROLE_ASSIGN feature and is audit-logged.
 * - assignedBy records the acting administrator's identity.
 */

export interface UserRole {
  /** FK → users.id. Part of composite PK. ON DELETE CASCADE. */
  userId: string;

  /** FK → roles.id. Part of composite PK. ON DELETE CASCADE. */
  roleId: string;

  assignedAt: Date;

  /** Identity of the administrator who made the assignment. */
  assignedBy: string;
}

export interface UserRoleWithRelations extends UserRole {
  user?: import('./User').User;
  role?: import('./Role').Role;
}
