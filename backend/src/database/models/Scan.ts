/**
 * Scan — Point-in-time scan execution record.
 *
 * Purpose:
 * - Records a single scan run against a repository.
 * - Tracks scan status lifecycle: processing → completed | failed.
 * - Acts as the anchor for all scan-derived data (components, reports, triage).
 *
 * Ownership:
 * - Managed by: sca module
 *
 * Relationships:
 * - Belongs To: Repository               (repository_id FK, ON DELETE CASCADE)
 * - Has Many:   GeneratedReport          (scan_id FK, ON DELETE CASCADE)
 * - Has Many:   ScanComponent            (scan_id composite PK, ON DELETE CASCADE)
 * - Has Many:   VulnerabilityTriageState (scan_id FK)
 *
 * Security Considerations:
 * - No soft-delete — scan history is immutable audit evidence; never delete rows.
 * - No updatedAt — status is terminal; prevents silent mutation of scan records.
 * - createdBy should capture scanner runtime identity (CI job ID, user ID);
 *   never log sensitive CI secrets or tokens in this field.
 * - Status transitions must be validated at the service layer; the DB CHECK
 *   constraint is the last line of defence, not the first.
 */

export type ScanStatus = 'processing' | 'completed' | 'failed';

export type ScanTriggeredMode = 'ci_cd' | 'cli' | 'web_upload';

export type ScanLanguage =
  | 'PYTHON'
  | 'JAVA'
  | 'CSHARP'
  | 'GO'
  | 'JAVASCRIPT'
  | 'RUST';

export interface Scan {
  /** App-generated UUIDv4 / ULID. */
  id: string;

  /** FK → repositories.id. ON DELETE CASCADE. */
  repositoryId: string;

  /** Current lifecycle status — CHECK constrained. */
  status: ScanStatus;

  /** How the scan was triggered — NULL if not recorded. */
  triggeredMode: ScanTriggeredMode | null;

  /** Primary language detected in the repository. */
  scanLang: ScanLanguage | null;

  createdAt: Date;

  /** Scanner runtime actor identity — CI job ID, user ID, or 'system'. */
  createdBy: string;

  /** NULL until status reaches 'completed' or 'failed'. */
  completedAt: Date | null;
}

export interface ScanWithRelations extends Scan {
  repository?:   import('./Repository').Repository;
  reports?:      import('./GeneratedReport').GeneratedReport[];
  components?:   import('./ScanComponent').ScanComponent[];
  triageStates?: import('./VulnerabilityTriageState').VulnerabilityTriageState[];
}
