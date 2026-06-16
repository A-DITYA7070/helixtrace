/**
 * IRoleService — Business contract for role management and user-role assignment.
 */
import type {
  RoleDto,
  CreateRoleInput,
  UpdateRoleInput,
  ListRolesParams,
  ListRolesResult,
} from '../types/role.types';

export interface IRoleService {
  createRole(input: CreateRoleInput, organizationId: string, actor: string): Promise<RoleDto>;
  getRole(id: string): Promise<RoleDto>;
  listRoles(params: ListRolesParams): Promise<ListRolesResult>;
  updateRole(id: string, input: UpdateRoleInput, actor: string): Promise<RoleDto>;
  deleteRole(id: string, actor: string): Promise<void>;
  assignRoleToUser(userId: string, roleId: string, actor: string): Promise<void>;
  removeRoleFromUser(userId: string, roleId: string, actor: string): Promise<void>;
  getUserRoles(userId: string): Promise<RoleDto[]>;
}
