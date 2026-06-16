/**
 * IRoleDao — Persistence contract for roles and user-role assignments.
 */
import type { Role } from '@prisma/client';

export interface CreateRoleRecord {
  organizationId: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
  actor: string;
}

export interface IRoleDao {
  create(data: CreateRoleRecord): Promise<Role>;
  findById(id: string): Promise<Role | null>;
  findByName(organizationId: string, name: string): Promise<Role | null>;
  list(params: { limit: number; offset: number }): Promise<{ items: Role[]; total: number }>;
  update(id: string, data: { name?: string; description?: string | null }, actor: string): Promise<Role>;
  softDelete(id: string, actor: string): Promise<void>;
  assignToUser(userId: string, roleId: string, actor: string): Promise<void>;
  removeFromUser(userId: string, roleId: string): Promise<void>;
  getRolesForUser(userId: string): Promise<Role[]>;
}
