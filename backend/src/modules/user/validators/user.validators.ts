/**
 * user.validators.ts — Request validation for the user module.
 */
import {
  asObject,
  requireString,
  optionalString,
  requireEmail,
  optionalMetadata,
} from '../../../shared/validators/validate';
import { authConfig } from '../../../config/auth.config';
import type { CreateUserInput, AdminUpdateUserInput, UpdateProfileInput } from '../types/user.types';

export function validateCreateUser(body: unknown): CreateUserInput {
  const obj = asObject(body);
  return {
    username: requireString(obj, 'username', { min: 3, max: 100 }),
    email: requireEmail(obj, 'email'),
    password: requireString(obj, 'password', { min: authConfig.password.minLength, max: 200 }),
    firstName: optionalString(obj, 'firstName', { max: 100 }) ?? null,
    lastName: optionalString(obj, 'lastName', { max: 100 }) ?? null,
    metadata: optionalMetadata(obj),
  };
}

export function validateAdminUpdateUser(body: unknown): AdminUpdateUserInput {
  const obj = asObject(body);
  return {
    email: obj.email !== undefined ? requireEmail(obj, 'email') : undefined,
    firstName: optionalString(obj, 'firstName', { max: 100 }),
    lastName: optionalString(obj, 'lastName', { max: 100 }),
    metadata: optionalMetadata(obj),
  };
}

export function validateUpdateProfile(body: unknown): UpdateProfileInput {
  const obj = asObject(body);
  return {
    firstName: optionalString(obj, 'firstName', { max: 100 }),
    lastName: optionalString(obj, 'lastName', { max: 100 }),
    metadata: optionalMetadata(obj),
  };
}

export function validateMetadataBody(body: unknown): Record<string, unknown> {
  const obj = asObject(body);
  return optionalMetadata(obj) ?? {};
}
