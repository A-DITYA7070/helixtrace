/**
 * IFeatureService — Business contract for feature management and permission
 * (role-feature) assignment.
 */
import type {
  FeatureDto,
  CreateFeatureInput,
  UpdateFeatureInput,
  ListFeaturesParams,
  ListFeaturesResult,
} from '../types/permission.types';

export interface IFeatureService {
  createFeature(input: CreateFeatureInput, actor: string): Promise<FeatureDto>;
  getFeature(id: string): Promise<FeatureDto>;
  listFeatures(params: ListFeaturesParams): Promise<ListFeaturesResult>;
  updateFeature(id: string, input: UpdateFeatureInput, actor: string): Promise<FeatureDto>;
  deleteFeature(id: string, actor: string): Promise<void>;
  assignFeatureToRole(roleId: string, featureId: string, actor: string): Promise<void>;
  removeFeatureFromRole(roleId: string, featureId: string, actor: string): Promise<void>;
  getRoleFeatures(roleId: string): Promise<FeatureDto[]>;
}
