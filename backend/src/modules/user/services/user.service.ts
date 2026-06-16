/**
 * user.service.ts — User management business logic. Controller → Service → DAO.
 *
 * Maps persistence rows to PublicUser (stripping the password hash), enforces
 * uniqueness, and owns the enable/disable lifecycle. Roles and permissions are
 * intentionally NOT mutable here — that is the role/permission modules' concern.
 */
import type { User } from '@prisma/client';
import { userDao } from '../dao/user.dao';
import type { IUserDao } from '../interfaces/IUserDao';
import type { IUserService } from '../interfaces/IUserService';
import type {
  PublicUser,
  CreateUserInput,
  AdminUpdateUserInput,
  UpdateProfileInput,
  ListUsersParams,
  ListUsersResult,
  UserStatus,
} from '../types/user.types';
import { hashPassword } from '../../../shared/libraries/password';
import { ConflictError } from '../../../shared/errors/ConflictError';
import { NotFoundError } from '../../../shared/errors/NotFoundError';

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    organizationId: user.organizationId,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    status: user.status as UserStatus,
    lastLoginAt: user.lastLoginAt,
    metadata: (user.metadata ?? {}) as Record<string, unknown>,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

class UserService implements IUserService {
  constructor(private readonly dao: IUserDao = userDao) {}

  async createUser(input: CreateUserInput, actor: string): Promise<PublicUser> {
    const existing = await this.dao.findByUsernameOrEmail(input.username);
    if (existing) {
      throw new ConflictError(`Username already in use: ${input.username}`, {
        userMessage: 'A user with that username or email already exists.',
      });
    }
    const emailTaken = await this.dao.findByEmail(input.email);
    if (emailTaken) {
      throw new ConflictError(`Email already in use: ${input.email}`, {
        userMessage: 'A user with that username or email already exists.',
      });
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.dao.create({
      organizationId: input.organizationId ?? 'default-community-tenant',
      username: input.username,
      email: input.email,
      passwordHash,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      metadata: input.metadata,
      actor,
    });
    return toPublicUser(user);
  }

  async getUser(id: string): Promise<PublicUser> {
    const user = await this.dao.findById(id);
    if (!user) throw new NotFoundError(`User not found: ${id}`);
    return toPublicUser(user);
  }

  async listUsers(params: ListUsersParams): Promise<ListUsersResult> {
    const { items, total } = await this.dao.list(params);
    return { items: items.map(toPublicUser), total, limit: params.limit, offset: params.offset };
  }

  async updateUser(id: string, input: AdminUpdateUserInput, actor: string): Promise<PublicUser> {
    await this.getUser(id); // ensure exists / not deleted

    if (input.email) {
      const emailOwner = await this.dao.findByEmail(input.email);
      if (emailOwner && emailOwner.id !== id) {
        throw new ConflictError(`Email already in use: ${input.email}`, {
          userMessage: 'That email is already in use.',
        });
      }
    }

    const updated = await this.dao.update(
      id,
      {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        metadata: input.metadata,
      },
      actor,
    );
    return toPublicUser(updated);
  }

  async disableUser(id: string, actor: string): Promise<PublicUser> {
    await this.getUser(id);
    return toPublicUser(await this.dao.setStatus(id, 'disabled', actor));
  }

  async enableUser(id: string, actor: string): Promise<PublicUser> {
    await this.getUser(id);
    await this.dao.resetFailedAttempts(id);
    return toPublicUser(await this.dao.setStatus(id, 'active', actor));
  }

  getProfile(userId: string): Promise<PublicUser> {
    return this.getUser(userId);
  }

  async updateProfile(userId: string, input: UpdateProfileInput, actor: string): Promise<PublicUser> {
    await this.getUser(userId);
    const updated = await this.dao.update(
      userId,
      { firstName: input.firstName, lastName: input.lastName, metadata: input.metadata },
      actor,
    );
    return toPublicUser(updated);
  }

  async getMetadata(userId: string): Promise<Record<string, unknown>> {
    const user = await this.getUser(userId);
    return user.metadata;
  }

  async updateMetadata(
    userId: string,
    metadata: Record<string, unknown>,
    actor: string,
  ): Promise<PublicUser> {
    await this.getUser(userId);
    return toPublicUser(await this.dao.updateMetadata(userId, metadata, actor));
  }
}

export const userService: IUserService = new UserService();
