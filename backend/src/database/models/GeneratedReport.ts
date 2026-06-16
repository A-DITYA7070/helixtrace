/**
 * GeneratedReport — A compliance export generated from a completed scan.
 *
 * Purpose:
 * - Tracks every CycloneDX / SPDX / HTML report produced from a scan.
 * - SHA-256 fileHash provides tamper-resistance verification on every download.
 * - Soft-delete clears dashboard history while the underlying file is retained
 *   in storage for audit and compliance purposes.
 *
 * Ownership:
 * - Managed by: reporting module
 *
 * Relationships:
 * - Belongs To: Scan         (scan_id FK, ON DELETE CASCADE)
 * - Belongs To: Organization (organization_id FK, ON DELETE CASCADE)
 *
 * Security Considerations:
 * - storagePath must never be returned raw to clients — proxy all downloads
 *   through the application layer to prevent path traversal or direct S3 URL exposure.
 * - fileHash (SHA-256) must be verified on every download request to detect tampering.
 * - reportFormat is CHECK-constrained at DB level; validate at service layer before write.
 * - No updatedAt — reports are immutable once generated; any re-generation creates a new row.
 */

export type ReportFormat = 'cyclonedx' | 'spdx' | 'html';

export interface GeneratedReport {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → scans.id. ON DELETE CASCADE. */
  scanId: string;

  /** FK → organizations.id. ON DELETE CASCADE. */
  organizationId: string;

  /** Output format of the report — CHECK constrained. */
  reportFormat: ReportFormat;

  /** SHA-256 hash of the generated file for tamper-resistance verification. */
  fileHash: string;

  /** Local filesystem path or cloud bucket URL (S3 / GCS key). Never expose raw to clients. */
  storagePath: string;

  createdAt: Date;
  createdBy: string;

  /** NULL = Active. Soft-delete hides from dashboard without removing the file backup. */
  deletedAt: Date | null;
}

export interface GeneratedReportWithRelations extends GeneratedReport {
  scan?:         import('./Scan').Scan;
  organization?: import('./Organization').Organization;
}
