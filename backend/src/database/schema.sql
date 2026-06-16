-- ============================================================
-- SCA Platform — PostgreSQL DDL
-- 4-Tier Architecture per PRD v1.0
-- Target: PostgreSQL 14+
-- Run order: extensions → enums → tier1 → tier2 → tier3 → tier4 → indexes → triggers
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";    -- gen_random_uuid() fallback
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- fuzzy package name search
CREATE EXTENSION IF NOT EXISTS "btree_gin";   -- GIN on scalar types

-- ============================================================
-- ENUMS
-- ============================================================
DO $$ BEGIN
    CREATE TYPE scan_status_enum AS ENUM ('processing', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE report_format_enum AS ENUM ('cyclonedx', 'spdx', 'html');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE triage_status_enum AS ENUM (
        'exploitable',
        'not_exploitable',
        'conditional',
        'under_review'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE range_type_enum AS ENUM ('SEMVER', 'ECOSYSTEM', 'GIT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- SHARED TRIGGER FUNCTION — updated_at auto-refresh
-- Applied to every table that has an updated_at column.
-- ============================================================
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION fn_set_updated_at() IS
    'Generic BEFORE UPDATE trigger. Sets updated_at = CURRENT_TIMESTAMP on every row update.';

-- ============================================================
-- TIER 1 — Administrative, Inventory & Reporting Domain
-- ============================================================

-- ----------------------------------------------------------
-- organizations
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
    id              VARCHAR(36)     NOT NULL,
    name            VARCHAR(255)    NOT NULL    DEFAULT 'default-community-tenant',
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at      TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_organizations PRIMARY KEY (id)
);

COMMENT ON TABLE  organizations              IS 'Root isolation boundary. V1: single row id=default-community-tenant. V3 SaaS: one row per tenant with RLS enforced on all child tables.';
COMMENT ON COLUMN organizations.id           IS 'App-generated UUIDv4 or ULID. Never DB-generated.';
COMMENT ON COLUMN organizations.name         IS 'Org display name. Defaults to default-community-tenant for V1 single-user mode.';
COMMENT ON COLUMN organizations.deleted_at   IS 'NULL = Active. Populated timestamp = soft-deleted. Partial unique index enforces name uniqueness only on active rows.';
COMMENT ON COLUMN organizations.updated_at   IS 'Auto-refreshed by trg_organizations_updated_at on every UPDATE.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_org_name_active
    ON organizations (name)
    WHERE deleted_at IS NULL;

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- Seed V1 community default tenant
INSERT INTO organizations (id, name, created_by, updated_by)
VALUES ('default-community-tenant', 'default-community-tenant', 'system', 'system')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------
-- repositories
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS repositories (
    id              VARCHAR(36)     NOT NULL,
    organization_id VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    name            VARCHAR(255)    NOT NULL,
    ecosystem       VARCHAR(50)     NOT NULL,
    repo_url        VARCHAR(500)    NOT NULL,
    repo_type       VARCHAR(50)     NOT NULL,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at      TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_repositories            PRIMARY KEY (id),
    CONSTRAINT fk_repositories_org        FOREIGN KEY (organization_id)
        REFERENCES organizations(id)      ON DELETE CASCADE,
    CONSTRAINT chk_repositories_ecosystem CHECK (ecosystem IN (
        'npm','maven','pip','cargo','go','nuget','rubygems','composer','hex','pub'
    )),
    CONSTRAINT chk_repositories_repo_type CHECK (repo_type IN (
        'git','zip_upload','local'
    ))
);

COMMENT ON TABLE  repositories                 IS 'Repositories/projects tied to an organisation. Partial unique index prevents name collision on soft-deleted rows (Challenge A mitigation).';
COMMENT ON COLUMN repositories.organization_id IS 'FK → organizations. Defaults to default-community-tenant for V1.';
COMMENT ON COLUMN repositories.ecosystem       IS 'Primary ecosystem of this repo — npm | maven | pip | cargo | go | nuget | rubygems | composer | hex | pub.';
COMMENT ON COLUMN repositories.repo_type       IS 'How source code is provided — git | zip_upload | local.';
COMMENT ON COLUMN repositories.deleted_at      IS 'NULL = Active. Partial unique index (organization_id, name) WHERE deleted_at IS NULL prevents collision.';
COMMENT ON COLUMN repositories.updated_at      IS 'Auto-refreshed by trg_repositories_updated_at on every UPDATE.';

-- Challenge A: Partial unique index — not a standard constraint
CREATE UNIQUE INDEX IF NOT EXISTS idx_repo_org_name_active
    ON repositories (organization_id, name)
    WHERE deleted_at IS NULL;

CREATE TRIGGER trg_repositories_updated_at
    BEFORE UPDATE ON repositories
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- scans
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS scans (
    id              VARCHAR(36)     NOT NULL,
    repository_id   VARCHAR(36)     NOT NULL,
    status          VARCHAR(50)     NOT NULL,
    triggered_mode  VARCHAR(255)                DEFAULT NULL,
    scan_lang       VARCHAR(255)                DEFAULT NULL,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    completed_at    TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_scans                PRIMARY KEY (id),
    CONSTRAINT fk_scans_repository     FOREIGN KEY (repository_id)
        REFERENCES repositories(id)    ON DELETE CASCADE,
    CONSTRAINT chk_scans_status        CHECK (status IN (
        'processing','completed','failed'
    ))
);

COMMENT ON TABLE  scans                 IS 'Point-in-time scan execution records. Intentionally no soft-delete (scan history is immutable evidence). No updated_at — status is terminal.';
COMMENT ON COLUMN scans.status          IS 'processing | completed | failed';
COMMENT ON COLUMN scans.triggered_mode  IS 'ci_cd | cli | web_upload — how this scan was initiated.';
COMMENT ON COLUMN scans.scan_lang       IS 'Primary language detected — PYTHON | JAVA | CSHARP | GO | JAVASCRIPT | RUST.';
COMMENT ON COLUMN scans.created_by      IS 'Scanner runtime actor identity — CI job ID, user ID, or system.';
COMMENT ON COLUMN scans.completed_at    IS 'NULL until status reaches completed or failed.';

CREATE INDEX IF NOT EXISTS idx_scans_repository
    ON scans (repository_id);

CREATE INDEX IF NOT EXISTS idx_scans_status
    ON scans (status, created_at DESC);

-- ----------------------------------------------------------
-- generated_reports
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS generated_reports (
    id              VARCHAR(36)     NOT NULL,
    scan_id         VARCHAR(36)     NOT NULL,
    organization_id VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    report_format   VARCHAR(30)     NOT NULL,
    file_hash       VARCHAR(64)     NOT NULL,
    storage_path    TEXT            NOT NULL,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at      TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_generated_reports        PRIMARY KEY (id),
    CONSTRAINT fk_reports_scan             FOREIGN KEY (scan_id)
        REFERENCES scans(id)               ON DELETE CASCADE,
    CONSTRAINT fk_reports_org             FOREIGN KEY (organization_id)
        REFERENCES organizations(id)       ON DELETE CASCADE,
    CONSTRAINT chk_reports_format          CHECK (report_format IN (
        'cyclonedx','spdx','html'
    ))
);

COMMENT ON TABLE  generated_reports              IS 'Tracks every compliance export generated from a scan. SHA-256 file_hash provides tamper-resistance. Soft-delete clears dashboard history while retaining the file in storage.';
COMMENT ON COLUMN generated_reports.file_hash    IS 'SHA-256 of the generated file. Verified on download to detect tampering.';
COMMENT ON COLUMN generated_reports.storage_path IS 'Local filesystem path or cloud bucket URL (S3/GCS key).';
COMMENT ON COLUMN generated_reports.deleted_at   IS 'NULL = Active. Soft-delete hides from dashboard without removing the file backup.';

CREATE INDEX IF NOT EXISTS idx_reports_scan
    ON generated_reports (scan_id);

CREATE INDEX IF NOT EXISTS idx_reports_org
    ON generated_reports (organization_id, created_at DESC)
    WHERE deleted_at IS NULL;

-- ============================================================
-- TIER 2 — Canonical Software Registry & Compliance Domain
-- ============================================================

-- ----------------------------------------------------------
-- master_components
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS master_components (
    id              VARCHAR(36)     NOT NULL,
    package_name    VARCHAR(255)    NOT NULL,
    version         VARCHAR(100)    NOT NULL,
    ecosystem       VARCHAR(50)     NOT NULL,
    purl            VARCHAR(500)    NOT NULL,

    CONSTRAINT pk_master_components        PRIMARY KEY (id),
    CONSTRAINT uq_package_identity         UNIQUE (ecosystem, package_name, version),
    CONSTRAINT uq_master_purl              UNIQUE (purl)
);

COMMENT ON TABLE  master_components           IS 'De-duplicated global component dictionary. One row per (ecosystem, package_name, version). Shared across all tenants — no organization_id, no soft-delete. Global, unsharded in V3 for unit economics.';
COMMENT ON COLUMN master_components.purl      IS 'Package URL per the PURL spec — e.g. pkg:npm/lodash@4.17.21. Required for CycloneDX/SPDX SBOM generation.';
COMMENT ON COLUMN master_components.ecosystem IS 'npm | pypi | maven | cargo | go | nuget | rubygems | composer | hex | pub';

CREATE INDEX IF NOT EXISTS idx_master_pkg_lookup
    ON master_components (ecosystem, package_name, version);

CREATE INDEX IF NOT EXISTS idx_master_purl
    ON master_components (purl);

-- Trigram index for fuzzy package name search (typosquat detection)
CREATE INDEX IF NOT EXISTS idx_master_pkg_name_trgm
    ON master_components USING gin (package_name gin_trgm_ops);

-- ----------------------------------------------------------
-- component_metadata
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS component_metadata (
    component_id    VARCHAR(36)     NOT NULL,
    release_date    DATE                        DEFAULT NULL,
    is_deprecated   BOOLEAN         NOT NULL    DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL    DEFAULT 'sync_worker',

    CONSTRAINT pk_component_metadata       PRIMARY KEY (component_id),
    CONSTRAINT fk_metadata_component       FOREIGN KEY (component_id)
        REFERENCES master_components(id)   ON DELETE CASCADE
);

COMMENT ON TABLE  component_metadata             IS '1:1 supplementary metadata for a component. Separated so the sync worker can update non-critical fields without touching the canonical identity record in master_components.';
COMMENT ON COLUMN component_metadata.updated_by  IS 'Feed synchroniser identity — sync_worker | manual_override.';
COMMENT ON COLUMN component_metadata.updated_at  IS 'Auto-refreshed by trg_component_metadata_updated_at on every UPDATE.';

CREATE TRIGGER trg_component_metadata_updated_at
    BEFORE UPDATE ON component_metadata
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- licenses
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS licenses (
    id              VARCHAR(50)     NOT NULL,
    name            VARCHAR(255)    NOT NULL,
    is_copyleft     BOOLEAN         NOT NULL    DEFAULT FALSE,

    CONSTRAINT pk_licenses PRIMARY KEY (id)
);

COMMENT ON TABLE  licenses           IS 'Static SPDX license lookup list. id IS the SPDX short identifier (MIT, Apache-2.0, GPL-3.0-or-later). No audit columns — seed/reference data.';
COMMENT ON COLUMN licenses.id        IS 'SPDX short identifier used directly as the primary key for human-readable joins.';
COMMENT ON COLUMN licenses.is_copyleft IS 'TRUE if this license requires derivative works to be distributed under the same terms.';

-- Seed common SPDX licenses
INSERT INTO licenses (id, name, is_copyleft) VALUES
    ('MIT',                'MIT License',                            FALSE),
    ('Apache-2.0',         'Apache License 2.0',                    FALSE),
    ('GPL-2.0-only',       'GNU General Public License v2.0 only',  TRUE),
    ('GPL-2.0-or-later',   'GNU General Public License v2.0+',      TRUE),
    ('GPL-3.0-only',       'GNU General Public License v3.0 only',  TRUE),
    ('GPL-3.0-or-later',   'GNU General Public License v3.0+',      TRUE),
    ('LGPL-2.1-only',      'GNU Lesser GPL v2.1 only',              TRUE),
    ('LGPL-2.1-or-later',  'GNU Lesser GPL v2.1+',                  TRUE),
    ('LGPL-3.0-only',      'GNU Lesser GPL v3.0 only',              TRUE),
    ('AGPL-3.0-only',      'GNU Affero GPL v3.0 only',              TRUE),
    ('MPL-2.0',            'Mozilla Public License 2.0',            TRUE),
    ('BSD-2-Clause',       'BSD 2-Clause Simplified License',       FALSE),
    ('BSD-3-Clause',       'BSD 3-Clause New or Revised License',   FALSE),
    ('ISC',                'ISC License',                           FALSE),
    ('CDDL-1.0',           'Common Development and Distribution',   TRUE),
    ('EPL-2.0',            'Eclipse Public License 2.0',            TRUE),
    ('Unlicense',          'The Unlicense',                         FALSE),
    ('CC0-1.0',            'Creative Commons Zero v1.0 Universal',  FALSE)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------
-- component_licenses  (many-to-many junction)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS component_licenses (
    component_id    VARCHAR(36)     NOT NULL,
    license_id      VARCHAR(50)     NOT NULL,

    CONSTRAINT pk_component_licenses       PRIMARY KEY (component_id, license_id),
    CONSTRAINT fk_complics_component       FOREIGN KEY (component_id)
        REFERENCES master_components(id)   ON DELETE CASCADE,
    CONSTRAINT fk_complics_license         FOREIGN KEY (license_id)
        REFERENCES licenses(id)            ON DELETE CASCADE
);

COMMENT ON TABLE component_licenses IS 'Many-to-many junction supporting dual/multi-licensing. A component version can simultaneously carry MIT AND Apache-2.0 (e.g. dual-licensed OSS). Pure junction — composite PK only.';

CREATE INDEX IF NOT EXISTS idx_complics_license
    ON component_licenses (license_id);

-- ----------------------------------------------------------
-- scan_components
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS scan_components (
    scan_id         VARCHAR(36)     NOT NULL,
    component_id    VARCHAR(36)     NOT NULL,
    is_transitive   BOOLEAN         NOT NULL    DEFAULT FALSE,

    CONSTRAINT pk_scan_components          PRIMARY KEY (scan_id, component_id),
    CONSTRAINT fk_scancomp_scan            FOREIGN KEY (scan_id)
        REFERENCES scans(id)               ON DELETE CASCADE,
    CONSTRAINT fk_scancomp_component       FOREIGN KEY (component_id)
        REFERENCES master_components(id)
);

COMMENT ON TABLE  scan_components              IS 'Flattened ingestion results linking a scan to detected components. Composite PK (scan_id, component_id). is_transitive=FALSE means direct root dependency.';
COMMENT ON COLUMN scan_components.is_transitive IS 'FALSE = direct root dependency declared in manifest. TRUE = transitive child sub-dependency.';

CREATE INDEX IF NOT EXISTS idx_scancomp_component
    ON scan_components (component_id);

-- ============================================================
-- TIER 3 — Threat Intelligence Domain (Normalized OSV/NVD Split)
-- ============================================================

-- ----------------------------------------------------------
-- vulnerabilities
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS vulnerabilities (
    id                  VARCHAR(36)     NOT NULL,
    cve_id              VARCHAR(50)     NOT NULL,
    source_identifier   VARCHAR(100)                DEFAULT NULL,
    description         TEXT                        DEFAULT NULL,
    published_date      DATE                        DEFAULT NULL,
    last_modified_at    DATE                        DEFAULT NULL,
    cwe_id              VARCHAR(20)                 DEFAULT NULL,
    cve_status          VARCHAR(50)                 DEFAULT NULL,
    severity            VARCHAR(20)                 DEFAULT NULL,
    cvss_metrics        TEXT[]                      DEFAULT NULL,
    "references"        JSONB                       DEFAULT NULL,
    global_tags         VARCHAR(50)[]               DEFAULT NULL,
    created_at          TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by          VARCHAR(255)    NOT NULL    DEFAULT 'feed_worker',

    CONSTRAINT pk_vulnerabilities          PRIMARY KEY (id),
    CONSTRAINT uq_vulnerabilities_cve_id   UNIQUE (cve_id),
    CONSTRAINT chk_vuln_severity           CHECK (severity IN (
        'Critical','High','Medium','Low','None',NULL
    )),
    CONSTRAINT chk_vuln_status             CHECK (cve_status IN (
        'ACTIVE','REJECTED','DISPUTED','MODIFIED','ANALYZED',NULL
    ))
);

COMMENT ON TABLE  vulnerabilities                  IS 'Core CVE/advisory metadata — left side of the OSV/NVD split model. One row per vulnerability ID. Global, unsharded. JIT cache: AI engine writes here on cache miss to prevent duplicate API calls.';
COMMENT ON COLUMN vulnerabilities.cve_id           IS 'Natural unique business key used as FK target in affected_ranges and triage tables. Format: CVE-yyyy-nnnn or OSV identifier.';
COMMENT ON COLUMN vulnerabilities.cvss_metrics     IS 'Array of CVSS vector strings supporting multiple CVSS versions — e.g. ["CVSS:3.1/AV:N/AC:L/...", "CVSS:4.0/AV:N/..."].';
COMMENT ON COLUMN vulnerabilities."references"     IS 'JSONB array of structured advisory links — [{url, type, source}].';
COMMENT ON COLUMN vulnerabilities.global_tags      IS 'Platform-wide signal tags — New | Exploited_In_Wild | KEV | Patch_Available.';
COMMENT ON COLUMN vulnerabilities.updated_by       IS 'Feed pipeline identity — feed_worker | ai_engine | manual_analyst.';
COMMENT ON COLUMN vulnerabilities.updated_at       IS 'Auto-refreshed by trg_vulnerabilities_updated_at on every UPDATE.';

CREATE INDEX IF NOT EXISTS idx_vuln_cve_id
    ON vulnerabilities (cve_id);

CREATE INDEX IF NOT EXISTS idx_vuln_severity
    ON vulnerabilities (severity);

CREATE INDEX IF NOT EXISTS idx_vuln_published
    ON vulnerabilities (published_date DESC);

-- GIN index for global_tags array search
CREATE INDEX IF NOT EXISTS idx_vuln_global_tags
    ON vulnerabilities USING gin (global_tags);

-- GIN index on references JSONB
CREATE INDEX IF NOT EXISTS idx_vuln_references
    ON vulnerabilities USING gin ("references");

CREATE TRIGGER trg_vulnerabilities_updated_at
    BEFORE UPDATE ON vulnerabilities
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- vulnerability_affected_ranges
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS vulnerability_affected_ranges (
    id                      VARCHAR(36)     NOT NULL,
    cve_id                  VARCHAR(50)     NOT NULL,
    ecosystem               VARCHAR(50)     NOT NULL,
    package_name            VARCHAR(255)    NOT NULL,
    range_type              VARCHAR(20)     NOT NULL    DEFAULT 'SEMVER',
    introduced_version      VARCHAR(100)                DEFAULT NULL,
    fixed_version           VARCHAR(100)                DEFAULT NULL,
    last_known_affected     VARCHAR(100)                DEFAULT NULL,
    introduced_normalized   INT[]                       DEFAULT NULL,
    fixed_normalized        INT[]                       DEFAULT NULL,
    created_at              TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by              VARCHAR(255)    NOT NULL    DEFAULT 'feed_worker',

    CONSTRAINT pk_vuln_affected_ranges     PRIMARY KEY (id),
    CONSTRAINT fk_ranges_cve              FOREIGN KEY (cve_id)
        REFERENCES vulnerabilities(cve_id) ON DELETE CASCADE,
    CONSTRAINT chk_ranges_range_type       CHECK (range_type IN (
        'SEMVER','ECOSYSTEM','GIT'
    )),
    CONSTRAINT chk_ranges_ecosystem        CHECK (ecosystem IN (
        'npm','pypi','maven','cargo','go','nuget','rubygems','composer','hex','pub'
    ))
);

COMMENT ON TABLE  vulnerability_affected_ranges                    IS 'Right side of the OSV/NVD split model. One CVE maps to N ranges across M ecosystems. Decoupling allows a single CVE to affect packages across npm, pypi, and maven independently.';
COMMENT ON COLUMN vulnerability_affected_ranges.range_type         IS 'OSV range type: SEMVER = standard semver comparison | ECOSYSTEM = ecosystem-native version scheme | GIT = git commit SHA range.';
COMMENT ON COLUMN vulnerability_affected_ranges.introduced_version IS 'First version in which the vulnerability was introduced. NULL = affects all versions before fixed_version.';
COMMENT ON COLUMN vulnerability_affected_ranges.fixed_version      IS 'First version that is NOT affected (exclusive upper bound). NULL = no fix available yet.';
COMMENT ON COLUMN vulnerability_affected_ranges.last_known_affected IS 'Inclusive upper bound when no fix exists. Used when fixed_version is NULL.';
COMMENT ON COLUMN vulnerability_affected_ranges.introduced_normalized IS 'V2/V3 stub: semver as integer array [major, minor, patch, pre_flag]. pre_flag: -1=alpha, -2=beta, 0=GA. Enables native DB integer array comparison.';
COMMENT ON COLUMN vulnerability_affected_ranges.fixed_normalized   IS 'V2/V3 stub: fixed_version as integer array. NULL in V1 — populated by V2 normalization worker.';
COMMENT ON COLUMN vulnerability_affected_ranges.updated_at         IS 'Auto-refreshed by trg_vuln_ranges_updated_at on every UPDATE.';

CREATE INDEX IF NOT EXISTS idx_affected_pkg
    ON vulnerability_affected_ranges (ecosystem, package_name);

CREATE INDEX IF NOT EXISTS idx_affected_cve_ecosystem
    ON vulnerability_affected_ranges (cve_id, ecosystem);

CREATE INDEX IF NOT EXISTS idx_affected_range_type
    ON vulnerability_affected_ranges (range_type);

CREATE TRIGGER trg_vuln_ranges_updated_at
    BEFORE UPDATE ON vulnerability_affected_ranges
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ============================================================
-- TIER 4 — Risk Audit & Compliance Domain
-- ============================================================

-- ----------------------------------------------------------
-- vulnerability_triage_states
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS vulnerability_triage_states (
    id              VARCHAR(36)     NOT NULL,
    organization_id VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    scan_id         VARCHAR(36)     NOT NULL,
    cve_id          VARCHAR(50)     NOT NULL,
    current_status  VARCHAR(50)     NOT NULL    DEFAULT 'under_review',
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL,
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL,
    deleted_at      TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_triage_states            PRIMARY KEY (id),
    CONSTRAINT fk_triage_org               FOREIGN KEY (organization_id)
        REFERENCES organizations(id)       ON DELETE CASCADE,
    CONSTRAINT fk_triage_scan              FOREIGN KEY (scan_id)
        REFERENCES scans(id),
    CONSTRAINT fk_triage_cve              FOREIGN KEY (cve_id)
        REFERENCES vulnerabilities(cve_id) ON DELETE CASCADE,
    CONSTRAINT chk_triage_status           CHECK (current_status IN (
        'exploitable','not_exploitable','conditional','under_review'
    ))
);

COMMENT ON TABLE  vulnerability_triage_states              IS 'Current definitive triage posture for a CVE within an org scan. Soft-delete resets to un-reviewed baseline. Every write triggers an audit log insert (Challenge D mitigation).';
COMMENT ON COLUMN vulnerability_triage_states.current_status IS 'exploitable | not_exploitable | conditional | under_review — exactly 4 vectors per PRD.';
COMMENT ON COLUMN vulnerability_triage_states.created_by   IS 'Security analyst identity — mandatory, enforced NOT NULL.';
COMMENT ON COLUMN vulnerability_triage_states.updated_by   IS 'Security analyst identity — mandatory, enforced NOT NULL.';
COMMENT ON COLUMN vulnerability_triage_states.deleted_at   IS 'NULL = Active. Soft-delete resets to baseline — captured in risk_audit_logs as DELETED/RESET event.';
COMMENT ON COLUMN vulnerability_triage_states.updated_at   IS 'Auto-refreshed by trg_triage_states_updated_at on every UPDATE.';

-- Challenge A: Partial unique index
CREATE UNIQUE INDEX IF NOT EXISTS idx_triage_unique_active
    ON vulnerability_triage_states (organization_id, cve_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_triage_scan
    ON vulnerability_triage_states (scan_id);

CREATE INDEX IF NOT EXISTS idx_triage_cve
    ON vulnerability_triage_states (cve_id);

CREATE TRIGGER trg_triage_states_updated_at
    BEFORE UPDATE ON vulnerability_triage_states
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- risk_audit_logs
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS risk_audit_logs (
    id                      VARCHAR(36)     NOT NULL,
    organization_id         VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    cve_id                  VARCHAR(50)     NOT NULL,
    previous_status         VARCHAR(50)                 DEFAULT NULL,
    new_status              VARCHAR(50)     NOT NULL,
    actor_identity          VARCHAR(255)    NOT NULL,
    justification_comment   TEXT            NOT NULL,
    created_at              TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_risk_audit_logs          PRIMARY KEY (id),
    CONSTRAINT fk_audit_org               FOREIGN KEY (organization_id)
        REFERENCES organizations(id)       ON DELETE CASCADE
    -- NOTE: cve_id is intentionally NOT a FK — log entries must survive
    --       even if a CVE is removed from the vulnerabilities table.
);

COMMENT ON TABLE  risk_audit_logs                       IS 'Strictly append-only compliance ledger. NEVER updated or deleted — no updated_at, no deleted_at. Populated exclusively by the triage trigger. cve_id is denorm (not FK) so entries survive CVE deletion.';
COMMENT ON COLUMN risk_audit_logs.cve_id                IS 'Denormalised reference — intentionally not a FK. Preserves log entry even if the CVE record is later deleted or rejected.';
COMMENT ON COLUMN risk_audit_logs.previous_status       IS 'NULL only for the very first triage event on this CVE within the org.';
COMMENT ON COLUMN risk_audit_logs.new_status            IS 'exploitable | not_exploitable | conditional | under_review | DELETED | RESET';
COMMENT ON COLUMN risk_audit_logs.justification_comment IS 'Mandatory compliance sign-off text — enforced NOT NULL at DB level, application layer must also validate non-empty.';
COMMENT ON COLUMN risk_audit_logs.created_at            IS 'APPEND-ONLY. No updated_at, no deleted_at on this table — ever.';

CREATE INDEX IF NOT EXISTS idx_audit_timeline
    ON risk_audit_logs (organization_id, cve_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_actor
    ON risk_audit_logs (actor_identity, created_at DESC);

-- ============================================================
-- CHALLENGE D MITIGATION:
-- DB Trigger — auto-insert into risk_audit_logs on every
-- INSERT, UPDATE, or soft-DELETE of vulnerability_triage_states
-- Guarantees transactional alignment — no triage change can
-- exist without a corresponding audit row.
-- ============================================================
CREATE OR REPLACE FUNCTION fn_triage_audit_logger()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE
    v_previous_status   VARCHAR(50);
    v_new_status        VARCHAR(50);
    v_actor             VARCHAR(255);
    v_justification     TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- First-time triage creation
        v_previous_status := NULL;
        v_new_status      := NEW.current_status;
        v_actor           := NEW.created_by;
        v_justification   := 'Initial triage state set to: ' || NEW.current_status;

    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
            -- Soft-delete = reset to baseline
            v_previous_status := OLD.current_status;
            v_new_status      := 'DELETED';
            v_actor           := NEW.updated_by;
            v_justification   := 'Triage reset to un-reviewed baseline (soft-deleted).';
        ELSE
            -- Normal status change
            v_previous_status := OLD.current_status;
            v_new_status      := NEW.current_status;
            v_actor           := NEW.updated_by;
            -- Application MUST set a session variable for justification:
            -- SET LOCAL app.triage_justification = 'reason text';
            v_justification   := COALESCE(
                current_setting('app.triage_justification', TRUE),
                'Status changed from ' || OLD.current_status || ' to ' || NEW.current_status
            );
        END IF;
    END IF;

    INSERT INTO risk_audit_logs (
        id,
        organization_id,
        cve_id,
        previous_status,
        new_status,
        actor_identity,
        justification_comment,
        created_at
    ) VALUES (
        gen_random_uuid()::VARCHAR(36),
        NEW.organization_id,
        NEW.cve_id,
        v_previous_status,
        v_new_status,
        v_actor,
        v_justification,
        CURRENT_TIMESTAMP
    );

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION fn_triage_audit_logger() IS
    'AFTER INSERT/UPDATE trigger on vulnerability_triage_states. '
    'Guarantees every triage change — including soft-deletes — '
    'produces a corresponding append-only row in risk_audit_logs '
    'within the same transaction (Challenge D mitigation). '
    'Application should SET LOCAL app.triage_justification = ''reason'' '
    'before each triage write for richer audit messages.';

CREATE TRIGGER trg_triage_audit_log
    AFTER INSERT OR UPDATE ON vulnerability_triage_states
    FOR EACH ROW EXECUTE FUNCTION fn_triage_audit_logger();

-- ============================================================
-- MATERIALIZED VIEW — Scan Risk Summary Dashboard
-- Avoids recalculating multi-join aggregates on every page load.
-- Refresh: SELECT refresh_scan_risk_summary(); (async/low-priority)
-- ============================================================
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_scan_risk_summary AS
SELECT
    s.id                                                AS scan_id,
    s.repository_id,
    r.organization_id,
    r.name                                              AS repository_name,
    r.ecosystem,
    s.status                                            AS scan_status,
    s.created_at                                        AS scan_date,
    COUNT(DISTINCT sc.component_id)                     AS total_components,
    COUNT(DISTINCT sc.component_id)
        FILTER (WHERE sc.is_transitive = FALSE)         AS direct_components,
    COUNT(DISTINCT sc.component_id)
        FILTER (WHERE sc.is_transitive = TRUE)          AS transitive_components,
    COUNT(DISTINCT var.cve_id)                          AS total_vulnerabilities,
    COUNT(DISTINCT var.cve_id)
        FILTER (WHERE v.severity = 'Critical')          AS critical_count,
    COUNT(DISTINCT var.cve_id)
        FILTER (WHERE v.severity = 'High')              AS high_count,
    COUNT(DISTINCT var.cve_id)
        FILTER (WHERE v.severity = 'Medium')            AS medium_count,
    COUNT(DISTINCT var.cve_id)
        FILTER (WHERE v.severity = 'Low')               AS low_count,
    COUNT(DISTINCT vts.id)
        FILTER (WHERE vts.current_status = 'exploitable'
                  AND vts.deleted_at IS NULL)           AS exploitable_count,
    COUNT(DISTINCT vts.id)
        FILTER (WHERE vts.current_status = 'not_exploitable'
                  AND vts.deleted_at IS NULL)           AS not_exploitable_count,
    COUNT(DISTINCT vts.id)
        FILTER (WHERE vts.current_status = 'under_review'
                  AND vts.deleted_at IS NULL)           AS under_review_count
FROM scans s
JOIN repositories r
    ON r.id = s.repository_id
    AND r.deleted_at IS NULL
LEFT JOIN scan_components sc
    ON sc.scan_id = s.id
LEFT JOIN master_components mc
    ON mc.id = sc.component_id
LEFT JOIN vulnerability_affected_ranges var
    ON var.ecosystem    = mc.ecosystem
   AND var.package_name = mc.package_name
LEFT JOIN vulnerabilities v
    ON v.cve_id = var.cve_id
LEFT JOIN vulnerability_triage_states vts
    ON vts.scan_id = s.id
   AND vts.cve_id  = var.cve_id
WHERE s.status = 'completed'
GROUP BY
    s.id, s.repository_id, r.organization_id, r.name,
    r.ecosystem, s.status, s.created_at
WITH DATA;

COMMENT ON MATERIALIZED VIEW mv_scan_risk_summary IS
    'Pre-aggregated scan risk dashboard data. '
    'Refresh after each completed scan or on a low-priority schedule. '
    'Challenge B mitigation: deleted_at IS NULL filters built in here '
    'so no dashboard query can accidentally surface soft-deleted data.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_scan_risk_scan_id
    ON mv_scan_risk_summary (scan_id);

CREATE INDEX IF NOT EXISTS idx_mv_scan_risk_org
    ON mv_scan_risk_summary (organization_id, scan_date DESC);

-- Convenience refresh function
CREATE OR REPLACE FUNCTION refresh_scan_risk_summary()
RETURNS VOID
LANGUAGE SQL AS $$
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_scan_risk_summary;
$$;

COMMENT ON FUNCTION refresh_scan_risk_summary() IS
    'Call after each scan completes or via a scheduled pg_cron job. '
    'CONCURRENTLY allows reads during refresh (requires unique index).';

-- ============================================================
-- ROW LEVEL SECURITY (V3 SaaS stubs)
-- Enable once moving to V3 multi-tenant SaaS.
-- Application must SET LOCAL app.organization_id = '<id>'
-- before every transaction.
-- ============================================================

-- ALTER TABLE repositories              ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scans                     ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE generated_reports         ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scan_components           ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE vulnerability_triage_states ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE risk_audit_logs           ENABLE ROW LEVEL SECURITY;
--
-- CREATE POLICY tenant_isolation ON repositories
--     USING (organization_id = current_setting('app.organization_id')::VARCHAR);
-- (repeat for each RLS-enabled table)