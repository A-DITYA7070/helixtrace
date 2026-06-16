/**
 * ComponentMetadata — Supplementary metadata for a canonical component.
 *
 * Purpose:
 * - Separated from MasterComponent so the sync worker can update non-critical
 *   fields without touching the canonical identity record.
 * - Tracks deprecation status and release date per component version.
 *
 * Ownership:
 * - Managed by: sbom module (sync worker)
 *
 * Relationships:
 * - Belongs To: MasterComponent (component_id PK + FK, 1:1, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - updatedBy must always record the feed synchroniser identity ('sync_worker' or
 *   'manual_override'); never allow user-supplied identity override.
 * - isDeprecated is used in risk scoring; ensure the sync worker cannot be
 *   spoofed into marking active packages as deprecated.
 */
export interface ComponentMetadata {
  /** PK + FK → master_components.id. 1:1 relationship. ON DELETE CASCADE. */
  componentId: string;

  /** Release date of this component version as published in the ecosystem registry. */
  releaseDate: Date | null;

  /** TRUE if the package has been marked deprecated in the upstream registry. */
  isDeprecated: boolean;

  createdAt: Date;

  /** Auto-refreshed by DB trigger trg_component_metadata_updated_at on every UPDATE. */
  updatedAt: Date;

  /** Feed synchroniser identity — 'sync_worker' | 'manual_override'. */
  updatedBy: string;
}

export interface ComponentMetadataWithRelations extends ComponentMetadata {
  component?: import('./MasterComponent').MasterComponent;
}
