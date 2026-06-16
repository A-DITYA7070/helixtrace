/**
 * feature.dao.ts — Feature + role-feature persistence (Prisma).
 */
import { randomUUID } from 'node:crypto';
import type { Feature } from '@prisma/client';
import { prisma } from '../../../database/prismaClient';
import type { IFeatureDao, CreateFeatureRecord } from '../interfaces/IFeatureDao';

class FeatureDao implements IFeatureDao {
  create(data: CreateFeatureRecord): Promise<Feature> {
    return prisma.feature.create({
      data: {
        id: randomUUID(),
        key: data.key,
        description: data.description ?? null,
        createdBy: data.actor,
        updatedBy: data.actor,
      },
    });
  }

  findById(id: string): Promise<Feature | null> {
    return prisma.feature.findFirst({ where: { id, deletedAt: null } });
  }

  findByKey(key: string): Promise<Feature | null> {
    return prisma.feature.findFirst({ where: { key, deletedAt: null } });
  }

  async list(params: { limit: number; offset: number }): Promise<{ items: Feature[]; total: number }> {
    const [items, total] = await Promise.all([
      prisma.feature.findMany({
        where: { deletedAt: null },
        orderBy: { key: 'asc' },
        take: params.limit,
        skip: params.offset,
      }),
      prisma.feature.count({ where: { deletedAt: null } }),
    ]);
    return { items, total };
  }

  update(id: string, data: { key?: string; description?: string | null }, actor: string): Promise<Feature> {
    return prisma.feature.update({
      where: { id },
      data: {
        ...(data.key !== undefined ? { key: data.key } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        updatedBy: actor,
      },
    });
  }

  async softDelete(id: string, actor: string): Promise<void> {
    await prisma.feature.update({ where: { id }, data: { deletedAt: new Date(), updatedBy: actor } });
  }

  async assignToRole(roleId: string, featureId: string, actor: string): Promise<void> {
    await prisma.roleFeature.upsert({
      where: { roleId_featureId: { roleId, featureId } },
      update: {},
      create: { roleId, featureId, assignedBy: actor },
    });
  }

  async removeFromRole(roleId: string, featureId: string): Promise<void> {
    await prisma.roleFeature.deleteMany({ where: { roleId, featureId } });
  }

  async getFeaturesForRole(roleId: string): Promise<Feature[]> {
    const rows = await prisma.roleFeature.findMany({
      where: { roleId, feature: { deletedAt: null } },
      include: { feature: true },
    });
    return rows.map((row) => row.feature);
  }
}

export const featureDao: IFeatureDao = new FeatureDao();
