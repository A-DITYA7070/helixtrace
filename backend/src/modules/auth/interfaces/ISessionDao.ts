/**
 * ISessionDao — Persistence contract for login sessions.
 */
import type { Session } from '@prisma/client';

export interface CreateSessionRecord {
  userId: string;
  refreshTokenHash: string;
  refreshExpiresAt: Date;
  userAgent?: string | null;
  ipAddress?: string | null;
}

export interface ISessionDao {
  create(data: CreateSessionRecord): Promise<Session>;
  findById(id: string): Promise<Session | null>;
  findByRefreshHash(refreshTokenHash: string): Promise<Session | null>;
  rotate(id: string, newRefreshTokenHash: string, newRefreshExpiresAt: Date): Promise<void>;
  revoke(id: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
}
