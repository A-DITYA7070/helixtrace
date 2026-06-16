/**
 * IUserDao — Persistence contract for users.
 *
 * Returns raw Prisma User rows (including password_hash) — the service layer is
 * responsible for stripping sensitive fields before anything leaves the module.
 */
import type { User } from '@prisma/client';
import type { UserStatus } from '../types/user.types';

export interface CreateUserRecord {
  organizationId: string;
  username: string;
  email: string;
  passwordHash: string;
  firstName?: string | null;
  lastName?: string | null;
  metadata?: Record<string, unknown>;
  actor: string;
}

export interface IUserDao {
  create(data: CreateUserRecord): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByUsernameOrEmail(identifier: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  list(params: { limit: number; offset: number }): Promise<{ items: User[]; total: number }>;
  update(id: string, data: Partial<Pick<User, 'email' | 'firstName' | 'lastName'>> & { metadata?: Record<string, unknown> }, actor: string): Promise<User>;
  setStatus(id: string, status: UserStatus, actor: string): Promise<User>;
  softDelete(id: string, actor: string): Promise<void>;
  incrementFailedAttempts(id: string): Promise<number>;
  resetFailedAttempts(id: string): Promise<void>;
  lockUntil(id: string, until: Date): Promise<void>;
  updatePassword(id: string, passwordHash: string, actor: string): Promise<void>;
  updateLastLogin(id: string): Promise<void>;
  updateMetadata(id: string, metadata: Record<string, unknown>, actor: string): Promise<User>;
}
