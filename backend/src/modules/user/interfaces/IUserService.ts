/**
 * IUserService — Business contract for user management.
 */
import type {
  PublicUser,
  CreateUserInput,
  AdminUpdateUserInput,
  UpdateProfileInput,
  ListUsersParams,
  ListUsersResult,
} from '../types/user.types';

export interface IUserService {
  createUser(input: CreateUserInput, actor: string): Promise<PublicUser>;
  getUser(id: string): Promise<PublicUser>;
  listUsers(params: ListUsersParams): Promise<ListUsersResult>;
  updateUser(id: string, input: AdminUpdateUserInput, actor: string): Promise<PublicUser>;
  disableUser(id: string, actor: string): Promise<PublicUser>;
  enableUser(id: string, actor: string): Promise<PublicUser>;
  getProfile(userId: string): Promise<PublicUser>;
  updateProfile(userId: string, input: UpdateProfileInput, actor: string): Promise<PublicUser>;
  getMetadata(userId: string): Promise<Record<string, unknown>>;
  updateMetadata(userId: string, metadata: Record<string, unknown>, actor: string): Promise<PublicUser>;
}
