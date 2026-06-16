/**
 * Session — A login session.
 *
 * Purpose:
 * - One row per login. The session id is embedded in the access token (sid claim);
 *   revoking the row immediately invalidates that session's access tokens.
 * - refreshTokenHash is the SHA-256 of the current refresh token and rotates in
 *   place on every refresh — plaintext refresh tokens are never stored.
 *
 * Ownership:
 * - Managed by: auth module
 *
 * Relationships:
 * - Belongs To: User (user_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Logout revokes one session; logout-all and password reset revoke every
 *   session for the user. The authenticate middleware rejects revoked sessions.
 * - Only the SHA-256 hash of the refresh token is persisted (uniqueness enforced).
 * - userAgent / ipAddress are captured for forensics; treat as untrusted input.
 */

export interface Session {
  /** App-generated UUIDv4 / ULID. Embedded as the access token `sid` claim. */
  id: string;

  /** FK → users.id. ON DELETE CASCADE. */
  userId: string;

  /** SHA-256 hex of the current refresh token (64 chars). Rotates on refresh. Unique. */
  refreshTokenHash: string;

  /** Absolute refresh-token expiry. */
  refreshExpiresAt: Date;

  /** NULL = active. Populated timestamp = revoked (logout / reset / all-sessions). */
  revokedAt: Date | null;

  userAgent: string | null;
  ipAddress: string | null;

  createdAt: Date;

  /** Updated on each successful refresh. */
  lastUsedAt: Date;
}

export interface SessionWithRelations extends Session {
  user?: import('./User').User;
}
