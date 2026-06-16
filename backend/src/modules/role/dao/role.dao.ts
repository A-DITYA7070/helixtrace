/**
 * role.dao.ts — Role + user-role persistence (Prisma).
 */
import { randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import type { IRoleDao, CreateRoleRecord } from '../interfaces/IRoleDao';

class RoleDao implements IRoleDao {
  create(data: CreateRoleRecord): Promise<Role> {
    return prisma.role.create({
      data: {
        id: randomUUID(),
        organizationId: data.organizationId,
        name: data.name,
        description: data.description ?? null,
        isSystem: data.isSystem ?? false,
        createdBy: data.actor,
        updatedBy: data.actor,
      },
    });
  }

  findById(id: string): Promise<Role | null> {
    return prisma.role.findFirst({ where: { id, deletedAt: null } });
  }

  findByName(organizationId: string, name: string): Promise<Role | null> {
    return prisma.role.findFirst({ where: { organizationId, name, deletedAt: null } });
  }

  async list(params: { limit: number; offset: number }): Promise<{ items: Role[]; total: number }> {
    const [items, total] = await Promise.all([
      prisma.role.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        take: params.limit,
        skip: params.offset,
      }),
      prisma.role.count({ where: { deletedAt: null } }),
    ]);
    return { items, total };
  }

  update(id: string, data: { name?: string; description?: string | null }, actor: string): Promise<Role> {
    return prisma.role.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        updatedBy: actor,
      },
    });
  }

  async softDelete(id: string, actor: string): Promise<void> {
    await prisma.role.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actor } });
  }

  async assignToUser(userId: string, roleId: string, actor: string): Promise<void> {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId, assignedBy: actor },
    });
  }

  async removeFromUser(userId: string, roleId: string): Promise<void> {
    await prisma.userRole.deleteMany({ where: { userId, roleId } });
  }

  async getRolesForUser(userId: string): Promise<Role[]> {
    const rows = await prisma.userRole.findMany({
      where: { userId, role: { deletedAt: null } },
      include: { role: true },
    });
    return rows.map((row) => row.role);
  }
}

export const roleDao: IRoleDao = new RoleDao();
