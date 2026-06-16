/**
 * auth.validators.ts — Request validation for the auth module.
 */
import { asObject, requireString, requireEmail, optionalString } from '../../../shared/validators/validate';
import { ValidationError } from '../../../shared/errors/ValidationError';
import { authConfig } from '../../../config/auth.config';
import type { LoginInput, RegisterInput } from '../types/auth.types';

export function validateRegister(body: unknown): RegisterInput {
  const obj = asObject(body);
  return {
    username: requireString(obj, 'username', { min: 3, max: 100 }),
    email: requireEmail(obj, 'email'),
    password: requireString(obj, 'password', { min: authConfig.password.minLength, max: 200 }),
    firstName: optionalString(obj, 'firstName', { max: 100 }) ?? null,
    lastName: optionalString(obj, 'lastName', { max: 100 }) ?? null,
  };
}

export function validateLogin(body: unknown): LoginInput {
  const obj = asObject(body);
  const raw = obj.identifier ?? obj.username ?? obj.email;
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new ValidationError('A username or email identifier is required', {
      metadata: { field: 'identifier' },
    });
  }
  return {
    identifier: raw.trim(),
    password: requireString(obj, 'password', { max: 200 }),
  };
}

export function validateRefresh(body: unknown): { refreshToken: string } {
  const obj = asObject(body);
  return { refreshToken: requireString(obj, 'refreshToken', { max: 500 }) };
}

export function validateForgotPassword(body: unknown): { email: string } {
  const obj = asObject(body);
  return { email: requireEmail(obj, 'email') };
}

export function validateResetPassword(body: unknown): { token: string; newPassword: string } {
  const obj = asObject(body);
  return {
    token: requireString(obj, 'token', { max: 500 }),
    newPassword: requireString(obj, 'newPassword', { min: authConfig.password.minLength, max: 200 }),
  };
}

export function validateChangePassword(body: unknown): { currentPassword: string; newPassword: string } {
  const obj = asObject(body);
  return {
    currentPassword: requireString(obj, 'currentPassword', { max: 200 }),
    newPassword: requireString(obj, 'newPassword', { min: authConfig.password.minLength, max: 200 }),
  };
}
