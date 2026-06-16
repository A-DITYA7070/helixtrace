/**
 * User — Platform user identity.
 *
 * Purpose:
 * - Authentication subject and authorization principal.
 * - Stores Argon2id password hashes only — never plaintext or reversible secrets.
 * - Carries account-lockout counters and an open metadata bag for custom attributes.
 *
 * Ownership:
 * - Managed by: auth + user modules
 *
 * Relationships:
 * - Belongs To: Organization        (organization_id FK, ON DELETE CASCADE)
 * - Has Many:   UserRole            (user_id FK — role assignments)
 * - Has Many:   Session             (user_id FK — login sessions)
 * - Has Many:   PasswordResetToken  (user_id FK)
 *
 * Security Considerations:
 * - passwordHash is an Argon2id digest; never expose it beyond the auth service.
 * - Partial unique indexes on (organization_id, username) and
 *   (organization_id, lower(email)) WHERE deleted_at IS NULL prevent active-row
 *   collisions while allowing soft-deleted reuse.
 * - status + lockedUntil drive account lockout; only the auth service should mutate them.
 * - metadata is user-influenced; validate/encode before rendering downstream.
 */

export type UserStatus = 'active' | 'disabled' | 'locked';

export interface User {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → organizations.id. Defaults to 'default-community-tenant' for V1. */
  organizationId: string;

  /** Login username — unique among active rows within an organization. */
  username: string;

  /** Email — unique (case-insensitive) among active rows within an organization. */
  email: string;

  /** Argon2id password digest. Never returned to clients. */
  passwordHash: string;

  firstName: string | null;
  lastName: string | null;

  /** Account state — CHECK constrained. */
  status: UserStatus;

  /** Consecutive failed login count; reset to 0 on success. */
  failedLoginAttempts: number;

  /** When set and in the future, the account is locked until this time. */
  lockedUntil: Date | null;

  /** Timestamp of the most recent successful login. */
  lastLoginAt: Date | null;

  /** Open JSONB bag for custom attributes (department, team, employee id, ...). */
  metadata: Record<string, unknown>;

  createdAt: Date;
  createdBy: string;

  /** Auto-refreshed by DB trigger trg_users_updated_at on every UPDATE. */
  updatedAt: Date;
  updatedBy: string;

  /** NULL = Active. Populated timestamp = soft-deleted. */
  deletedAt: Date | null;
}

export interface UserWithRelations extends User {
  organization?:        import('./Organization').Organization;
  userRoles?:           import('./UserRole').UserRole[];
  sessions?:            import('./Session').Session[];
  passwordResetTokens?: import('./PasswordResetToken').PasswordResetToken[];
}
