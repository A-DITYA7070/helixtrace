/**
 * IFeatureDao — Persistence contract for features and role-feature assignments.
 */
import type { Feature } from '@prisma/client';

export interface CreateFeatureRecord {
  key: string;
  description?: string | null;
  actor: string;
}

export interface IFeatureDao {
  create(data: CreateFeatureRecord): Promise<Feature>;
  findById(id: string): Promise<Feature | null>;
  findByKey(key: string): Promise<Feature | null>;
  list(params: { limit: number; offset: number }): Promise<{ items: Feature[]; total: number }>;
  update(id: string, data: { key?: string; description?: string | null }, actor: string): Promise<Feature>;
  softDelete(id: string, actor: string): Promise<void>;
  assignToRole(roleId: string, featureId: string, actor: string): Promise<void>;
  removeFromRole(roleId: string, featureId: string): Promise<void>;
  getFeaturesForRole(roleId: string): Promise<Feature[]>;
}
