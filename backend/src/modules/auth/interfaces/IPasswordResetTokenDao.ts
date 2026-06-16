/**
 * IPasswordResetTokenDao — Persistence contract for password-reset tokens.
 */
import type { PasswordResetToken } from '@prisma/client';

export interface IPasswordResetTokenDao {
  create(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<PasswordResetToken>;
  findByHash(tokenHash: string): Promise<PasswordResetToken | null>;
  markUsed(id: string): Promise<void>;
  /** Remove all not-yet-used tokens for a user (e.g. after a successful reset). */
  deleteUnusedForUser(userId: string): Promise<void>;
}
