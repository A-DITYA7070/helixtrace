/**
 * user.dao.ts — User persistence (Prisma). Controller → Service → DAO.
 *
 * Only this layer talks to the database for the user table. All reads exclude
 * soft-deleted rows unless a lifecycle operation requires otherwise.
 */
import { randomUUID } from 'node:crypto';
import type { User } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import type { IUserDao, CreateUserRecord } from '../interfaces/IUserDao';
import type { UserStatus } from '../types/user.types';

class UserDao implements IUserDao {
  create(data: CreateUserRecord): Promise<User> {
    return prisma.user.create({
      data: {
        id: randomUUID(),
        organizationId: data.organizationId,
        username: data.username,
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        metadata: (data.metadata ?? {}) as object,
        createdBy: data.actor,
        updatedBy: data.actor,
      },
    });
  }

  findById(id: string): Promise<User | null> {
    return prisma.user.findFirst({ where: { id, deletedAt: null } });
  }

  findByUsernameOrEmail(identifier: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ username: identifier }, { email: { equals: identifier, mode: 'insensitive' } }],
      },
    });
  }

  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: { deletedAt: null, email: { equals: email, mode: 'insensitive' } },
    });
  }

  async list(params: { limit: number; offset: number }): Promise<{ items: User[]; total: number }> {
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: params.limit,
        skip: params.offset,
      }),
      prisma.user.count({ where: { deletedAt: null } }),
    ]);
    return { items, total };
  }

  update(
    id: string,
    data: Partial<Pick<User, 'email' | 'firstName' | 'lastName'>> & { metadata?: Record<string, unknown> },
    actor: string,
  ): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.metadata !== undefined ? { metadata: data.metadata as object } : {}),
        updatedBy: actor,
      },
    });
  }

  setStatus(id: string, status: UserStatus, actor: string): Promise<User> {
    return prisma.user.update({ where: { id }, data: { status, updatedBy: actor } });
  }

  async softDelete(id: string, actor: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'disabled', updatedBy: actor },
    });
  }

  async incrementFailedAttempts(id: string): Promise<number> {
    const updated = await prisma.user.update({
      where: { id },
      data: { failedLoginAttempts: { increment: 1 } },
      select: { failedLoginAttempts: true },
    });
    return updated.failedLoginAttempts;
  }

  async resetFailedAttempts(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  }

  async lockUntil(id: string, until: Date): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { status: 'locked', lockedUntil: until },
    });
  }

  async updatePassword(id: string, passwordHash: string, actor: string): Promise<void> {
    await prisma.user.update({ where: { id }, data: { passwordHash, updatedBy: actor } });
  }

  async updateLastLogin(id: string): Promise<void> {
    await prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() } });
  }

  updateMetadata(id: string, metadata: Record<string, unknown>, actor: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: { metadata: metadata as object, updatedBy: actor },
    });
  }
}

export const userDao: IUserDao = new UserDao();
