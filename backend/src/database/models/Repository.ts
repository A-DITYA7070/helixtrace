/**
 * Repository — A source-code repository / project tied to an organisation.
 *
 * Purpose:
 * - Represents a scannable codebase or dependency manifest.
 * - Tracks ecosystem, source type, and org ownership per repo.
 *
 * Ownership:
 * - Managed by: sca module
 *
 * Relationships:
 * - Belongs To: Organization (organization_id FK, ON DELETE CASCADE)
 * - Has Many:   Scan         (repository_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Partial unique index on (organization_id, name) WHERE deleted_at IS NULL
 *   prevents soft-delete name collision across tenants (Challenge A mitigation).
 * - repoUrl must be validated against an allowlist of trusted hosts before any
 *   fetch to prevent SSRF attacks.
 * - ecosystem and repoType are CHECK-constrained at DB level; validate at the
 *   service layer before write to avoid leaking constraint errors to clients.
 */

export type RepositoryEcosystem =
  | 'npm'
  | 'maven'
  | 'pip'
  | 'cargo'
  | 'go'
  | 'nuget'
  | 'rubygems'
  | 'composer'
  | 'hex'
  | 'pub';

export type RepositoryType = 'git' | 'zip_upload' | 'local';

export interface Repository {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → organizations.id. Defaults to 'default-community-tenant' for V1. */
  organizationId: string;

  name: string;

  /** Primary ecosystem of the repo — CHECK constrained. */
  ecosystem: RepositoryEcosystem;

  repoUrl: string;

  /** How source code is provided — CHECK constrained. */
  repoType: RepositoryType;

  createdAt: Date;
  createdBy: string;

  /** Auto-refreshed by DB trigger trg_repositories_updated_at on every UPDATE. */
  updatedAt: Date;
  updatedBy: string;

  /** NULL = Active. Partial unique index prevents name collision on soft-deleted rows. */
  deletedAt: Date | null;
}

export interface RepositoryWithRelations extends Repository {
  organization?: import('./Organization').Organization;
  scans?:        import('./Scan').Scan[];
}
