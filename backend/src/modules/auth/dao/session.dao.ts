/**
 * session.dao.ts — Login-session persistence (Prisma).
 */
import { randomUUID } from 'node:crypto';
import type { Session } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import type { ISessionDao, CreateSessionRecord } from '../interfaces/ISessionDao';

class SessionDao implements ISessionDao {
  create(data: CreateSessionRecord): Promise<Session> {
    return prisma.session.create({
      data: {
        id: randomUUID(),
        userId: data.userId,
        refreshTokenHash: data.refreshTokenHash,
        refreshExpiresAt: data.refreshExpiresAt,
        userAgent: data.userAgent ?? null,
        ipAddress: data.ipAddress ?? null,
      },
    });
  }

  findById(id: string): Promise<Session | null> {
    return prisma.session.findUnique({ where: { id } });
  }

  findByRefreshHash(refreshTokenHash: string): Promise<Session | null> {
    return prisma.session.findUnique({ where: { refreshTokenHash } });
  }

  async rotate(id: string, newRefreshTokenHash: string, newRefreshExpiresAt: Date): Promise<void> {
    await prisma.session.update({
      where: { id },
      data: {
        refreshTokenHash: newRefreshTokenHash,
        refreshExpiresAt: newRefreshExpiresAt,
        lastUsedAt: new Date(),
      },
    });
  }

  async revoke(id: string): Promise<void> {
    await prisma.session.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}

export const sessionDao: ISessionDao = new SessionDao();
