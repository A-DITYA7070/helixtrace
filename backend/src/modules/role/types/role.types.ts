/**
 * role.types.ts — Role module data contracts.
 */
export interface RoleDto {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRoleInput {
  name: string;
  description?: string | null;
}

export interface UpdateRoleInput {
  name?: string;
  description?: string | null;
}

export interface ListRolesParams {
  limit: number;
  offset: number;
}

export interface ListRolesResult {
  items: RoleDto[];
  total: number;
  limit: number;
  offset: number;
}
