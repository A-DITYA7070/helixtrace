/**
 * user.types.ts — User module data contracts.
 */
export type UserStatus = 'active' | 'disabled' | 'locked';

/** User shape safe to return to clients — never includes the password hash. */
export interface PublicUser {
  id: string;
  organizationId: string;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: UserStatus;
  lastLoginAt: Date | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  firstName?: string | null;
  lastName?: string | null;
  organizationId?: string;
  metadata?: Record<string, unknown>;
}

/** Administrative update — cannot touch roles, permissions, or system fields. */
export interface AdminUpdateUserInput {
  email?: string;
  firstName?: string | null;
  lastName?: string | null;
  metadata?: Record<string, unknown>;
}

/** Self-service profile update. */
export interface UpdateProfileInput {
  firstName?: string | null;
  lastName?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ListUsersParams {
  limit: number;
  offset: number;
}

export interface ListUsersResult {
  items: PublicUser[];
  total: number;
  limit: number;
  offset: number;
}
