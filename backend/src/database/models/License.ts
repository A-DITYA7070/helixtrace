/**
 * License — Static SPDX license lookup table.
 *
 * Purpose:
 * - Reference list of SPDX short identifiers used across the platform.
 * - isCopyleft flag drives compliance policy decisions at reporting time.
 * - id IS the SPDX identifier itself, making joins human-readable.
 *
 * Ownership:
 * - Managed by: sbom module (seed / reference data — rarely changes)
 *
 * Relationships:
 * - Has Many: ComponentLicense (license_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - Seed / reference data — no audit columns required.
 * - Do not expose a write API for this table; new licenses are added only via
 *   migration or seed script.
 * - isCopyleft misclassification can lead to compliance policy bypass; validate
 *   against the authoritative SPDX list before seeding new entries.
 */
export interface License {
  /** SPDX short identifier — e.g. 'MIT', 'Apache-2.0', 'GPL-3.0-or-later'. Used as PK. */
  id: string;

  /** Full human-readable SPDX license name. */
  name: string;

  /** TRUE if this license requires derivative works to be distributed under the same terms. */
  isCopyleft: boolean;
}

export interface LicenseWithRelations extends License {
  componentLicenses?: import('./ComponentLicense').ComponentLicense[];
}
