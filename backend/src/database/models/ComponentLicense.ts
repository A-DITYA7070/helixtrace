/**
 * ComponentLicense — Many-to-many junction between components and licenses.
 *
 * Purpose:
 * - Supports dual / multi-licensing per component version.
 *   e.g. lodash@4.17.21 is simultaneously MIT AND Apache-2.0.
 * - Pure junction — composite PK (componentId, licenseId) only; no surrogate key.
 *
 * Ownership:
 * - Managed by: sbom module
 *
 * Relationships:
 * - Belongs To: MasterComponent (component_id FK, ON DELETE CASCADE)
 * - Belongs To: License         (license_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - licenseId values must be validated against the licenses table before insert;
 *   do not accept arbitrary license strings from user input or feed payloads.
 */
export interface ComponentLicense {
  /** FK → master_components.id. Part of composite PK. ON DELETE CASCADE. */
  componentId: string;

  /** FK → licenses.id (SPDX identifier). Part of composite PK. ON DELETE CASCADE. */
  licenseId: string;
}

export interface ComponentLicenseWithRelations extends ComponentLicense {
  component?: import('./MasterComponent').MasterComponent;
  license?:   import('./License').License;
}
