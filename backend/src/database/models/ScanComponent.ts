/**
 * ScanComponent — Flattened ingestion result linking a scan to a detected component.
 *
 * Purpose:
 * - Records which canonical components were found in a specific scan.
 * - isTransitive distinguishes direct manifest dependencies from transitive
 *   sub-dependencies (drives SBOM depth classification).
 * - Composite PK (scanId, componentId) — no surrogate key.
 *
 * Ownership:
 * - Managed by: sca module (scan ingestion pipeline)
 *
 * Relationships:
 * - Belongs To: Scan            (scan_id FK, ON DELETE CASCADE)
 * - Belongs To: MasterComponent (component_id FK)
 *
 * Security Considerations:
 * - Rows written only by the internal scan ingestion pipeline; no user-facing
 *   write API should touch this table directly.
 * - componentId must reference an existing MasterComponent; the DAO layer must
 *   resolve or upsert the canonical record before inserting here.
 */
export interface ScanComponent {
  /** FK → scans.id. Part of composite PK. ON DELETE CASCADE. */
  scanId: string;

  /** FK → master_components.id. Part of composite PK. */
  componentId: string;

  /** FALSE = direct root dependency declared in manifest. TRUE = transitive sub-dependency. */
  isTransitive: boolean;
}

export interface ScanComponentWithRelations extends ScanComponent {
  scan?:      import('./Scan').Scan;
  component?: import('./MasterComponent').MasterComponent;
}
