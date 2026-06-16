// Central model barrel — import all DB types and enums from here.
// Never import directly from individual model files in application code.

// ── Tier 1 — Administrative, Inventory & Reporting ─────────────────────────
export type { Organization, OrganizationWithRelations } from './Organization';

export type { Repository, RepositoryWithRelations, RepositoryEcosystem, RepositoryType } from './Repository';

export type { Scan, ScanWithRelations, ScanStatus, ScanTriggeredMode, ScanLanguage } from './Scan';

export type { GeneratedReport, GeneratedReportWithRelations, ReportFormat } from './GeneratedReport';

// ── Tier 2 — Canonical Software Registry & Compliance ──────────────────────
export type { MasterComponent, MasterComponentWithRelations, ComponentEcosystem } from './MasterComponent';

export type { ComponentMetadata, ComponentMetadataWithRelations } from './ComponentMetadata';

export type { License, LicenseWithRelations } from './License';

export type { ComponentLicense, ComponentLicenseWithRelations } from './ComponentLicense';

export type { ScanComponent, ScanComponentWithRelations } from './ScanComponent';

// ── Tier 3 — Threat Intelligence ───────────────────────────────────────────
export type { Vulnerability, VulnerabilityWithRelations, VulnerabilitySeverity, CveStatus } from './Vulnerability';

export type {
  VulnerabilityAffectedRange,
  VulnerabilityAffectedRangeWithRelations,
  AffectedRangeType,
  AffectedRangeEcosystem,
} from './VulnerabilityAffectedRange';

// ── Tier 4 — Risk Audit & Compliance ───────────────────────────────────────
export type {
  VulnerabilityTriageState,
  VulnerabilityTriageStateWithRelations,
  TriageStatus,
} from './VulnerabilityTriageState';

export type { RiskAuditLog, RiskAuditLogWithRelations, AuditNewStatus } from './RiskAuditLog';

// ── Auth / RBAC / User Management Domain (migration 0002) ──────────────────
export type { User, UserWithRelations, UserStatus } from './User';

export type { Role, RoleWithRelations } from './Role';

export type { Feature, FeatureWithRelations } from './Feature';

export type { UserRole, UserRoleWithRelations } from './UserRole';

export type { RoleFeature, RoleFeatureWithRelations } from './RoleFeature';

export type { Session, SessionWithRelations } from './Session';

export type { PasswordResetToken, PasswordResetTokenWithRelations } from './PasswordResetToken';
