-- ============================================================
-- Migration: 0001_initial_schema
-- SCA Platform — PostgreSQL DDL (initial)
-- Source: src/database/schema.sql
-- Target: PostgreSQL 14+
-- Run order: extensions → triggers → tier1 → tier2 → tier3 → tier4
--            → indexes → audit_trigger → materialized_view
-- NOTE: Partial unique indexes, DB triggers, and the materialized view
--       cannot be expressed in prisma/schema.prisma and are applied here.
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- ============================================================
-- SHARED TRIGGER FUNCTION — updated_at auto-refresh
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

COMMENT ON TABLE  organizations            IS 'Root isolation boundary. V1: single row id=default-community-tenant. V3 SaaS: one row per tenant with RLS.';
COMMENT ON COLUMN organizations.deleted_at IS 'NULL = Active. Partial unique index enforces name uniqueness only on active rows.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_org_name_active
    ON organizations (name)
    WHERE deleted_at IS NULL;

CREATE TRIGGER trg_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------------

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
    CONSTRAINT pk_repositories        PRIMARY KEY (id),
    CONSTRAINT fk_repositories_org    FOREIGN KEY (organization_id)
        REFERENCES organizations(id)  ON DELETE CASCADE,
    CONSTRAINT chk_repositories_ecosystem CHECK (ecosystem IN (
        'npm','maven','pip','cargo','go','nuget','rubygems','composer','hex','pub'
    )),
    CONSTRAINT chk_repositories_repo_type CHECK (repo_type IN (
        'git','zip_upload','local'
    ))
);

-- Challenge A: partial unique index — not expressible in Prisma schema
CREATE UNIQUE INDEX IF NOT EXISTS idx_repo_org_name_active
    ON repositories (organization_id, name)
    WHERE deleted_at IS NULL;

CREATE TRIGGER trg_repositories_updated_at
    BEFORE UPDATE ON repositories
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS scans (
    id              VARCHAR(36)     NOT NULL,
    repository_id   VARCHAR(36)     NOT NULL,
    status          VARCHAR(50)     NOT NULL,
    triggered_mode  VARCHAR(255)                DEFAULT NULL,
    scan_lang       VARCHAR(255)                DEFAULT NULL,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    completed_at    TIMESTAMPTZ                 DEFAULT NULL,
    CONSTRAINT pk_scans             PRIMARY KEY (id),
    CONSTRAINT fk_scans_repository  FOREIGN KEY (repository_id)
        REFERENCES repositories(id) ON DELETE CASCADE,
    CONSTRAINT chk_scans_status     CHECK (status IN ('processing','completed','failed'))
);

CREATE INDEX IF NOT EXISTS idx_scans_repository ON scans (repository_id);
CREATE INDEX IF NOT EXISTS idx_scans_status     ON scans (status, created_at DESC);

-- ----------------------------------------------------------------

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
    CONSTRAINT pk_generated_reports  PRIMARY KEY (id),
    CONSTRAINT fk_reports_scan       FOREIGN KEY (scan_id)
        REFERENCES scans(id)         ON DELETE CASCADE,
    CONSTRAINT fk_reports_org        FOREIGN KEY (organization_id)
        REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT chk_reports_format    CHECK (report_format IN ('cyclonedx','spdx','html'))
);

CREATE INDEX IF NOT EXISTS idx_reports_scan ON generated_reports (scan_id);
CREATE INDEX IF NOT EXISTS idx_reports_org
    ON generated_reports (organization_id, created_at DESC)
    WHERE deleted_at IS NULL;

-- ============================================================
-- TIER 2 — Canonical Software Registry & Compliance Domain
-- ============================================================

CREATE TABLE IF NOT EXISTS master_components (
    id              VARCHAR(36)     NOT NULL,
    package_name    VARCHAR(255)    NOT NULL,
    version         VARCHAR(100)    NOT NULL,
    ecosystem       VARCHAR(50)     NOT NULL,
    purl            VARCHAR(500)    NOT NULL,
    CONSTRAINT pk_master_components  PRIMARY KEY (id),
    CONSTRAINT uq_package_identity   UNIQUE (ecosystem, package_name, version),
    CONSTRAINT uq_master_purl        UNIQUE (purl)
);

CREATE INDEX IF NOT EXISTS idx_master_pkg_lookup
    ON master_components (ecosystem, package_name, version);

-- Trigram index for fuzzy package name search / typosquat detection
CREATE INDEX IF NOT EXISTS idx_master_pkg_name_trgm
    ON master_components USING gin (package_name gin_trgm_ops);

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS component_metadata (
    component_id    VARCHAR(36)     NOT NULL,
    release_date    DATE                        DEFAULT NULL,
    is_deprecated   BOOLEAN         NOT NULL    DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL    DEFAULT 'sync_worker',
    CONSTRAINT pk_component_metadata   PRIMARY KEY (component_id),
    CONSTRAINT fk_metadata_component   FOREIGN KEY (component_id)
        REFERENCES master_components(id) ON DELETE CASCADE
);

CREATE TRIGGER trg_component_metadata_updated_at
    BEFORE UPDATE ON component_metadata
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS licenses (
    id              VARCHAR(50)     NOT NULL,
    name            VARCHAR(255)    NOT NULL,
    is_copyleft     BOOLEAN         NOT NULL    DEFAULT FALSE,
    CONSTRAINT pk_licenses PRIMARY KEY (id)
);

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS component_licenses (
    component_id    VARCHAR(36)     NOT NULL,
    license_id      VARCHAR(50)     NOT NULL,
    CONSTRAINT pk_component_licenses  PRIMARY KEY (component_id, license_id),
    CONSTRAINT fk_complics_component  FOREIGN KEY (component_id)
        REFERENCES master_components(id) ON DELETE CASCADE,
    CONSTRAINT fk_complics_license    FOREIGN KEY (license_id)
        REFERENCES licenses(id)        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_complics_license ON component_licenses (license_id);

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS scan_components (
    scan_id         VARCHAR(36)     NOT NULL,
    component_id    VARCHAR(36)     NOT NULL,
    is_transitive   BOOLEAN         NOT NULL    DEFAULT FALSE,
    CONSTRAINT pk_scan_components    PRIMARY KEY (scan_id, component_id),
    CONSTRAINT fk_scancomp_scan      FOREIGN KEY (scan_id)
        REFERENCES scans(id)         ON DELETE CASCADE,
    CONSTRAINT fk_scancomp_component FOREIGN KEY (component_id)
        REFERENCES master_components(id)
);

CREATE INDEX IF NOT EXISTS idx_scancomp_component ON scan_components (component_id);

-- ============================================================
-- TIER 3 — Threat Intelligence Domain (Normalized OSV/NVD Split)
-- ============================================================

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
    CONSTRAINT pk_vulnerabilities        PRIMARY KEY (id),
    CONSTRAINT uq_vulnerabilities_cve_id UNIQUE (cve_id),
    CONSTRAINT chk_vuln_severity CHECK (severity IN (
        'Critical','High','Medium','Low','None',NULL
    )),
    CONSTRAINT chk_vuln_status   CHECK (cve_status IN (
        'ACTIVE','REJECTED','DISPUTED','MODIFIED','ANALYZED',NULL
    ))
);

CREATE INDEX IF NOT EXISTS idx_vuln_cve_id     ON vulnerabilities (cve_id);
CREATE INDEX IF NOT EXISTS idx_vuln_severity   ON vulnerabilities (severity);
CREATE INDEX IF NOT EXISTS idx_vuln_published  ON vulnerabilities (published_date DESC);
CREATE INDEX IF NOT EXISTS idx_vuln_global_tags ON vulnerabilities USING gin (global_tags);
CREATE INDEX IF NOT EXISTS idx_vuln_references  ON vulnerabilities USING gin ("references");

CREATE TRIGGER trg_vulnerabilities_updated_at
    BEFORE UPDATE ON vulnerabilities
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------------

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
    CONSTRAINT pk_vuln_affected_ranges  PRIMARY KEY (id),
    CONSTRAINT fk_ranges_cve            FOREIGN KEY (cve_id)
        REFERENCES vulnerabilities(cve_id) ON DELETE CASCADE,
    CONSTRAINT chk_ranges_range_type    CHECK (range_type IN ('SEMVER','ECOSYSTEM','GIT')),
    CONSTRAINT chk_ranges_ecosystem     CHECK (ecosystem IN (
        'npm','pypi','maven','cargo','go','nuget','rubygems','composer','hex','pub'
    ))
);

CREATE INDEX IF NOT EXISTS idx_affected_pkg          ON vulnerability_affected_ranges (ecosystem, package_name);
CREATE INDEX IF NOT EXISTS idx_affected_cve_ecosystem ON vulnerability_affected_ranges (cve_id, ecosystem);
CREATE INDEX IF NOT EXISTS idx_affected_range_type    ON vulnerability_affected_ranges (range_type);

CREATE TRIGGER trg_vuln_ranges_updated_at
    BEFORE UPDATE ON vulnerability_affected_ranges
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ============================================================
-- TIER 4 — Risk Audit & Compliance Domain
-- ============================================================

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
    CONSTRAINT pk_triage_states   PRIMARY KEY (id),
    CONSTRAINT fk_triage_org      FOREIGN KEY (organization_id)
        REFERENCES organizations(id)       ON DELETE CASCADE,
    CONSTRAINT fk_triage_scan     FOREIGN KEY (scan_id)
        REFERENCES scans(id),
    CONSTRAINT fk_triage_cve      FOREIGN KEY (cve_id)
        REFERENCES vulnerabilities(cve_id) ON DELETE CASCADE,
    CONSTRAINT chk_triage_status  CHECK (current_status IN (
        'exploitable','not_exploitable','conditional','under_review'
    ))
);

-- Challenge A: partial unique index — not expressible in Prisma schema
CREATE UNIQUE INDEX IF NOT EXISTS idx_triage_unique_active
    ON vulnerability_triage_states (organization_id, cve_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_triage_scan ON vulnerability_triage_states (scan_id);
CREATE INDEX IF NOT EXISTS idx_triage_cve  ON vulnerability_triage_states (cve_id);

CREATE TRIGGER trg_triage_states_updated_at
    BEFORE UPDATE ON vulnerability_triage_states
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS risk_audit_logs (
    id                      VARCHAR(36)     NOT NULL,
    organization_id         VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    cve_id                  VARCHAR(50)     NOT NULL,
    previous_status         VARCHAR(50)                 DEFAULT NULL,
    new_status              VARCHAR(50)     NOT NULL,
    actor_identity          VARCHAR(255)    NOT NULL,
    justification_comment   TEXT            NOT NULL,
    created_at              TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_risk_audit_logs  PRIMARY KEY (id),
    CONSTRAINT fk_audit_org        FOREIGN KEY (organization_id)
        REFERENCES organizations(id) ON DELETE CASCADE
    -- cve_id is intentionally NOT a FK — preserves log on CVE deletion
);

CREATE INDEX IF NOT EXISTS idx_audit_timeline
    ON risk_audit_logs (organization_id, cve_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_actor
    ON risk_audit_logs (actor_identity, created_at DESC);

-- ============================================================
-- CHALLENGE D MITIGATION: Audit trigger
-- Every triage INSERT / UPDATE / soft-DELETE writes to risk_audit_logs
-- in the same transaction — tamper-evident, bypass-proof.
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
        v_previous_status := NULL;
        v_new_status      := NEW.current_status;
        v_actor           := NEW.created_by;
        v_justification   := 'Initial triage state set to: ' || NEW.current_status;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
            v_previous_status := OLD.current_status;
            v_new_status      := 'DELETED';
            v_actor           := NEW.updated_by;
            v_justification   := 'Triage reset to un-reviewed baseline (soft-deleted).';
        ELSE
            v_previous_status := OLD.current_status;
            v_new_status      := NEW.current_status;
            v_actor           := NEW.updated_by;
            v_justification   := COALESCE(
                current_setting('app.triage_justification', TRUE),
                'Status changed from ' || OLD.current_status || ' to ' || NEW.current_status
            );
        END IF;
    END IF;

    INSERT INTO risk_audit_logs (
        id, organization_id, cve_id, previous_status,
        new_status, actor_identity, justification_comment, created_at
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

CREATE TRIGGER trg_triage_audit_log
    AFTER INSERT OR UPDATE ON vulnerability_triage_states
    FOR EACH ROW EXECUTE FUNCTION fn_triage_audit_logger();

-- ============================================================
-- MATERIALIZED VIEW — Scan Risk Summary Dashboard
-- Refresh: SELECT refresh_scan_risk_summary();
-- Query via: prisma.$queryRaw`SELECT * FROM mv_scan_risk_summary WHERE ...`
-- ============================================================
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_scan_risk_summary AS
SELECT
    s.id                                                             AS scan_id,
    s.repository_id,
    r.organization_id,
    r.name                                                           AS repository_name,
    r.ecosystem,
    s.status                                                         AS scan_status,
    s.created_at                                                     AS scan_date,
    COUNT(DISTINCT sc.component_id)                                  AS total_components,
    COUNT(DISTINCT sc.component_id) FILTER (WHERE sc.is_transitive = FALSE) AS direct_components,
    COUNT(DISTINCT sc.component_id) FILTER (WHERE sc.is_transitive = TRUE)  AS transitive_components,
    COUNT(DISTINCT var.cve_id)                                       AS total_vulnerabilities,
    COUNT(DISTINCT var.cve_id) FILTER (WHERE v.severity = 'Critical') AS critical_count,
    COUNT(DISTINCT var.cve_id) FILTER (WHERE v.severity = 'High')     AS high_count,
    COUNT(DISTINCT var.cve_id) FILTER (WHERE v.severity = 'Medium')   AS medium_count,
    COUNT(DISTINCT var.cve_id) FILTER (WHERE v.severity = 'Low')      AS low_count,
    COUNT(DISTINCT vts.id) FILTER (WHERE vts.current_status = 'exploitable'     AND vts.deleted_at IS NULL) AS exploitable_count,
    COUNT(DISTINCT vts.id) FILTER (WHERE vts.current_status = 'not_exploitable' AND vts.deleted_at IS NULL) AS not_exploitable_count,
    COUNT(DISTINCT vts.id) FILTER (WHERE vts.current_status = 'under_review'    AND vts.deleted_at IS NULL) AS under_review_count
FROM scans s
JOIN repositories r
    ON r.id = s.repository_id AND r.deleted_at IS NULL
LEFT JOIN scan_components sc
    ON sc.scan_id = s.id
LEFT JOIN master_components mc
    ON mc.id = sc.component_id
LEFT JOIN vulnerability_affected_ranges var
    ON var.ecosystem = mc.ecosystem AND var.package_name = mc.package_name
LEFT JOIN vulnerabilities v
    ON v.cve_id = var.cve_id
LEFT JOIN vulnerability_triage_states vts
    ON vts.scan_id = s.id AND vts.cve_id = var.cve_id
WHERE s.status = 'completed'
GROUP BY s.id, s.repository_id, r.organization_id, r.name, r.ecosystem, s.status, s.created_at
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_scan_risk_scan_id ON mv_scan_risk_summary (scan_id);
CREATE INDEX IF NOT EXISTS idx_mv_scan_risk_org ON mv_scan_risk_summary (organization_id, scan_date DESC);

CREATE OR REPLACE FUNCTION refresh_scan_risk_summary()
RETURNS VOID LANGUAGE SQL AS $$
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_scan_risk_summary;
$$;
