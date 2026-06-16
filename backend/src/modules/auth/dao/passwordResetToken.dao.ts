/**
 * passwordResetToken.dao.ts — Password-reset token persistence (Prisma).
 */
import { randomUUID } from 'node:crypto';
import type { PasswordResetToken } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import type { IPasswordResetTokenDao } from '../interfaces/IPasswordResetTokenDao';

class PasswordResetTokenDao implements IPasswordResetTokenDao {
  create(data: { userId: string; tokenHash: string; expiresAt: Date }): Promise<PasswordResetToken> {
    return prisma.passwordResetToken.create({
      data: {
        id: randomUUID(),
        userId: data.userId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
      },
    });
  }

  findByHash(tokenHash: string): Promise<PasswordResetToken | null> {
    return prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  }

  async markUsed(id: string): Promise<void> {
    await prisma.passwordResetToken.update({ where: { id }, data: { usedAt: new Date() } });
  }

  async deleteUnusedForUser(userId: string): Promise<void> {
    await prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
  }
}

export const passwordResetTokenDao: IPasswordResetTokenDao = new PasswordResetTokenDao();
