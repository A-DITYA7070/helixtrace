/**
 * MasterComponent — De-duplicated global component dictionary.
 *
 * Purpose:
 * - Single canonical record per (ecosystem, packageName, version) triple.
 * - Shared across all tenants; forms the foundation of the software registry.
 * - purl (Package URL) is required for CycloneDX / SPDX SBOM generation.
 *
 * Ownership:
 * - Managed by: sbom module (registry sync worker)
 *
 * Relationships:
 * - Has One:  ComponentMetadata (component_id PK + FK, 1:1, ON DELETE CASCADE)
 * - Has Many: ComponentLicense  (component_id FK, ON DELETE CASCADE)
 * - Has Many: ScanComponent     (component_id FK)
 *
 * Security Considerations:
 * - Global, unsharded — no organizationId, no soft-delete.
 * - purl and packageName are user-influenced values; canonicalize and validate
 *   before write to prevent typosquatting injection into the global registry.
 * - Trigram GIN index on packageName enables fuzzy search for typosquat detection.
 * - New component records should only be created by trusted feed workers, not
 *   directly from user-uploaded manifests without sanitization.
 */

export type ComponentEcosystem =
  | 'npm'
  | 'pypi'
  | 'maven'
  | 'cargo'
  | 'go'
  | 'nuget'
  | 'rubygems'
  | 'composer'
  | 'hex'
  | 'pub';

export interface MasterComponent {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** Package name as published in the ecosystem registry — e.g. 'lodash', 'org.springframework:spring-core'. */
  packageName: string;

  /** Semantic version string as published in the ecosystem registry. */
  version: string;

  /** Package ecosystem — UNIQUE constraint on (ecosystem, packageName, version). */
  ecosystem: ComponentEcosystem;

  /** Package URL per the PURL spec — e.g. pkg:npm/lodash@4.17.21. Globally unique. */
  purl: string;
}

export interface MasterComponentWithRelations extends MasterComponent {
  metadata?:          import('./ComponentMetadata').ComponentMetadata | null;
  componentLicenses?: import('./ComponentLicense').ComponentLicense[];
  scanComponents?:    import('./ScanComponent').ScanComponent[];
}
