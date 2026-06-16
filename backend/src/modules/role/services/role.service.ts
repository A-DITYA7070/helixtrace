/**
 * role.service.ts — Role management + user-role assignment business logic.
 *
 * System roles cannot be deleted. Assignment/removal verifies both the user and
 * role exist, then writes an audit-log entry.
 */
import type { Role } from '@prisma/client';
import { roleDao } from '../dao/role.dao';
import type { IRoleDao } from '../interfaces/IRoleDao';
import type { IRoleService } from '../interfaces/IRoleService';
import type {
  RoleDto,
  CreateRoleInput,
  UpdateRoleInput,
  ListRolesParams,
  ListRolesResult,
} from '../types/role.types';
import { userService } from '../../user/services/user.service';
import { ConflictError } from '../../../shared/errors/ConflictError';
import { NotFoundError } from '../../../shared/errors/NotFoundError';
import { auditLogger } from '../../../shared/logging/auditLogger';

function toRoleDto(role: Role): RoleDto {
  return {
    id: role.id,
    organizationId: role.organizationId,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    createdAt: role.createdAt,
    updatedAt: role.updatedAt,
  };
}

class RoleService implements IRoleService {
  constructor(private readonly dao: IRoleDao = roleDao) {}

  async createRole(input: CreateRoleInput, organizationId: string, actor: string): Promise<RoleDto> {
    const existing = await this.dao.findByName(organizationId, input.name);
    if (existing) {
      throw new ConflictError(`Role already exists: ${input.name}`, {
        userMessage: 'A role with that name already exists.',
      });
    }
    const role = await this.dao.create({
      organizationId,
      name: input.name,
      description: input.description ?? null,
      isSystem: false,
      actor,
    });
    return toRoleDto(role);
  }

  private async getRoleOrThrow(id: string): Promise<Role> {
    const role = await this.dao.findById(id);
    if (!role) throw new NotFoundError(`Role not found: ${id}`);
    return role;
  }

  async getRole(id: string): Promise<RoleDto> {
    return toRoleDto(await this.getRoleOrThrow(id));
  }

  async listRoles(params: ListRolesParams): Promise<ListRolesResult> {
    const { items, total } = await this.dao.list(params);
    return { items: items.map(toRoleDto), total, limit: params.limit, offset: params.offset };
  }

  async updateRole(id: string, input: UpdateRoleInput, actor: string): Promise<RoleDto> {
    const role = await this.getRoleOrThrow(id);
    if (input.name && input.name !== role.name) {
      const clash = await this.dao.findByName(role.organizationId, input.name);
      if (clash && clash.id !== id) {
        throw new ConflictError(`Role already exists: ${input.name}`, {
          userMessage: 'A role with that name already exists.',
        });
      }
    }
    return toRoleDto(await this.dao.update(id, input, actor));
  }

  async deleteRole(id: string, actor: string): Promise<void> {
    const role = await this.getRoleOrThrow(id);
    if (role.isSystem) {
      throw new ConflictError(`Cannot delete system role: ${role.name}`, {
        userMessage: 'System roles cannot be deleted.',
      });
    }
    await this.dao.softDelete(id, actor);
  }

  async assignRoleToUser(userId: string, roleId: string, actor: string): Promise<void> {
    await userService.getUser(userId); // 404 if missing
    const role = await this.getRoleOrThrow(roleId);
    await this.dao.assignToUser(userId, roleId, actor);
    auditLogger.logAdministrativeAction({
      action: 'ASSIGN_ROLE',
      actorId: actor,
      targetId: userId,
      result: 'SUCCESS',
      metadata: { roleId, roleName: role.name },
    });
  }

  async removeRoleFromUser(userId: string, roleId: string, actor: string): Promise<void> {
    await userService.getUser(userId);
    const role = await this.getRoleOrThrow(roleId);
    await this.dao.removeFromUser(userId, roleId);
    auditLogger.logAdministrativeAction({
      action: 'REMOVE_ROLE',
      actorId: actor,
      targetId: userId,
      result: 'SUCCESS',
      metadata: { roleId, roleName: role.name },
    });
  }

  async getUserRoles(userId: string): Promise<RoleDto[]> {
    await userService.getUser(userId);
    const roles = await this.dao.getRolesForUser(userId);
    return roles.map(toRoleDto);
  }
}

export const roleService: IRoleService = new RoleService();
