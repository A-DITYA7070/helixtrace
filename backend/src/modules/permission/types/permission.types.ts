/**
 * permission.types.ts — Permission (feature) module data contracts.
 */
export interface FeatureDto {
  id: string;
  key: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFeatureInput {
  key: string;
  description?: string | null;
}

export interface UpdateFeatureInput {
  key?: string;
  description?: string | null;
}

export interface ListFeaturesParams {
  limit: number;
  offset: number;
}

export interface ListFeaturesResult {
  items: FeatureDto[];
  total: number;
  limit: number;
  offset: number;
}
