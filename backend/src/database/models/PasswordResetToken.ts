/**
 * PasswordResetToken — Single-use, expiring password-reset token.
 *
 * Purpose:
 * - Backs the forgot/reset-password flow. Only the SHA-256 hash of the token is
 *   stored; the plaintext is delivered to the user once and never persisted.
 *
 * Ownership:
 * - Managed by: auth module
 *
 * Relationships:
 * - Belongs To: User (user_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Single-use: usedAt is set on redemption; expired or used tokens are rejected.
 * - On a successful reset, all of the user's other unused tokens are deleted and
 *   all sessions revoked.
 * - tokenHash is unique; lookups are by hash, never by plaintext.
 */

export interface PasswordResetToken {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → users.id. ON DELETE CASCADE. */
  userId: string;

  /** SHA-256 hex of the reset token (64 chars). Unique. */
  tokenHash: string;

  /** Token expiry. */
  expiresAt: Date;

  /** NULL = unused. Populated timestamp = redeemed (single-use). */
  usedAt: Date | null;

  createdAt: Date;
}

export interface PasswordResetTokenWithRelations extends PasswordResetToken {
  user?: import('./User').User;
}
