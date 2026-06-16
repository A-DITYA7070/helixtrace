/**
 * role.validators.ts — Request validation for the role module.
 */
import { asObject, requireString, optionalString } from '../../../shared/validators/validate';
import type { CreateRoleInput, UpdateRoleInput } from '../types/role.types';

export function validateCreateRole(body: unknown): CreateRoleInput {
  const obj = asObject(body);
  return {
    name: requireString(obj, 'name', { min: 2, max: 100 }),
    description: optionalString(obj, 'description', { max: 255 }) ?? null,
  };
}

export function validateUpdateRole(body: unknown): UpdateRoleInput {
  const obj = asObject(body);
  return {
    name: optionalString(obj, 'name', { max: 100 }),
    description: optionalString(obj, 'description', { max: 255 }),
  };
}
