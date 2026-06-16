/**
 * feature.service.ts — Feature management + permission assignment logic.
 *
 * Assigning/removing a feature to a role verifies both exist, then writes an
 * audit-log entry (feature assignment is a privileged administrative action).
 */
import type { Feature } from '@prisma/client';
import { featureDao } from '../dao/feature.dao';
import type { IFeatureDao } from '../interfaces/IFeatureDao';
import type { IFeatureService } from '../interfaces/IFeatureService';
import type {
  FeatureDto,
  CreateFeatureInput,
  UpdateFeatureInput,
  ListFeaturesParams,
  ListFeaturesResult,
} from '../types/permission.types';
import { roleService } from '../../role/services/role.service';
import { ConflictError } from '../../../shared/errors/ConflictError';
import { NotFoundError } from '../../../shared/errors/NotFoundError';
import { auditLogger } from '../../../shared/logging/auditLogger';

function toFeatureDto(feature: Feature): FeatureDto {
  return {
    id: feature.id,
    key: feature.key,
    description: feature.description,
    createdAt: feature.createdAt,
    updatedAt: feature.updatedAt,
  };
}

class FeatureService implements IFeatureService {
  constructor(private readonly dao: IFeatureDao = featureDao) {}

  async createFeature(input: CreateFeatureInput, actor: string): Promise<FeatureDto> {
    const existing = await this.dao.findByKey(input.key);
    if (existing) {
      throw new ConflictError(`Feature already exists: ${input.key}`, {
        userMessage: 'A feature with that key already exists.',
      });
    }
    return toFeatureDto(await this.dao.create({ key: input.key, description: input.description ?? null, actor }));
  }

  private async getFeatureOrThrow(id: string): Promise<Feature> {
    const feature = await this.dao.findById(id);
    if (!feature) throw new NotFoundError(`Feature not found: ${id}`);
    return feature;
  }

  async getFeature(id: string): Promise<FeatureDto> {
    return toFeatureDto(await this.getFeatureOrThrow(id));
  }

  async listFeatures(params: ListFeaturesParams): Promise<ListFeaturesResult> {
    const { items, total } = await this.dao.list(params);
    return { items: items.map(toFeatureDto), total, limit: params.limit, offset: params.offset };
  }

  async updateFeature(id: string, input: UpdateFeatureInput, actor: string): Promise<FeatureDto> {
    const feature = await this.getFeatureOrThrow(id);
    if (input.key && input.key !== feature.key) {
      const clash = await this.dao.findByKey(input.key);
      if (clash && clash.id !== id) {
        throw new ConflictError(`Feature already exists: ${input.key}`, {
          userMessage: 'A feature with that key already exists.',
        });
      }
    }
    return toFeatureDto(await this.dao.update(id, input, actor));
  }

  async deleteFeature(id: string, actor: string): Promise<void> {
    await this.getFeatureOrThrow(id);
    await this.dao.softDelete(id, actor);
  }

  async assignFeatureToRole(roleId: string, featureId: string, actor: string): Promise<void> {
    await roleService.getRole(roleId); // 404 if missing
    const feature = await this.getFeatureOrThrow(featureId);
    await this.dao.assignToRole(roleId, featureId, actor);
    auditLogger.logAdministrativeAction({
      action: 'ASSIGN_FEATURE',
      actorId: actor,
      targetId: roleId,
      result: 'SUCCESS',
      metadata: { featureId, featureKey: feature.key },
    });
  }

  async removeFeatureFromRole(roleId: string, featureId: string, actor: string): Promise<void> {
    await roleService.getRole(roleId);
    const feature = await this.getFeatureOrThrow(featureId);
    await this.dao.removeFromRole(roleId, featureId);
    auditLogger.logAdministrativeAction({
      action: 'REMOVE_FEATURE',
      actorId: actor,
      targetId: roleId,
      result: 'SUCCESS',
      metadata: { featureId, featureKey: feature.key },
    });
  }

  async getRoleFeatures(roleId: string): Promise<FeatureDto[]> {
    await roleService.getRole(roleId);
    const features = await this.dao.getFeaturesForRole(roleId);
    return features.map(toFeatureDto);
  }
}

export const featureService: IFeatureService = new FeatureService();
