/**
 * feature.validators.ts — Request validation for the permission module.
 */
import { asObject, requireString, optionalString } from '../../../shared/validators/validate';
import type { CreateFeatureInput, UpdateFeatureInput } from '../types/permission.types';

export function validateCreateFeature(body: unknown): CreateFeatureInput {
  const obj = asObject(body);
  return {
    key: requireString(obj, 'key', { min: 2, max: 100 }),
    description: optionalString(obj, 'description', { max: 255 }) ?? null,
  };
}

export function validateUpdateFeature(body: unknown): UpdateFeatureInput {
  const obj = asObject(body);
  return {
    key: optionalString(obj, 'key', { max: 100 }),
    description: optionalString(obj, 'description', { max: 255 }),
  };
}
