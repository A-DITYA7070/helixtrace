-- ============================================================
-- Migration 0002 — Authentication / Authorization / RBAC / User Management
-- Adds: users, roles, features, user_roles, role_features,
--       sessions, password_reset_tokens.
-- Conventions follow 0001_initial_schema (VARCHAR(36) ids, snake_case,
-- soft-delete via deleted_at, partial unique indexes on active rows,
-- shared fn_set_updated_at() trigger).
-- ============================================================

-- ----------------------------------------------------------
-- users
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id                    VARCHAR(36)     NOT NULL,
    organization_id       VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    username              VARCHAR(100)    NOT NULL,
    email                 VARCHAR(255)    NOT NULL,
    password_hash         TEXT            NOT NULL,
    first_name            VARCHAR(100)                DEFAULT NULL,
    last_name             VARCHAR(100)                DEFAULT NULL,
    status                VARCHAR(20)     NOT NULL    DEFAULT 'active',
    failed_login_attempts INTEGER         NOT NULL    DEFAULT 0,
    locked_until          TIMESTAMPTZ                 DEFAULT NULL,
    last_login_at         TIMESTAMPTZ                 DEFAULT NULL,
    metadata              JSONB           NOT NULL    DEFAULT '{}'::jsonb,
    created_at            TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by            VARCHAR(255)    NOT NULL    DEFAULT 'system',
    updated_at            TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by            VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at            TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_users          PRIMARY KEY (id),
    CONSTRAINT fk_users_org      FOREIGN KEY (organization_id)
        REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT chk_users_status  CHECK (status IN ('active', 'disabled', 'locked'))
);

COMMENT ON TABLE  users               IS 'Platform user identities. Stores Argon2id password hashes only.';
COMMENT ON COLUMN users.status        IS 'active | disabled | locked';
COMMENT ON COLUMN users.metadata      IS 'Open JSONB bag for custom attributes (department, team, employee id, ...).';

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_org_username_active
    ON users (organization_id, username) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_org_email_active
    ON users (organization_id, lower(email)) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_users_org ON users (organization_id);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- roles
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id              VARCHAR(36)     NOT NULL,
    organization_id VARCHAR(36)     NOT NULL    DEFAULT 'default-community-tenant',
    name            VARCHAR(100)    NOT NULL,
    description     VARCHAR(255)                DEFAULT NULL,
    is_system       BOOLEAN         NOT NULL    DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    updated_at      TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by      VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at      TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_roles     PRIMARY KEY (id),
    CONSTRAINT fk_roles_org FOREIGN KEY (organization_id)
        REFERENCES organizations(id) ON DELETE CASCADE
);

COMMENT ON TABLE  roles           IS 'Named bundles of features. System roles (is_system) must not be deleted.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_roles_org_name_active
    ON roles (organization_id, name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_roles_org ON roles (organization_id);

CREATE TRIGGER trg_roles_updated_at
    BEFORE UPDATE ON roles
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- features  (application capabilities / permissions)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS features (
    id          VARCHAR(36)     NOT NULL,
    key         VARCHAR(100)    NOT NULL,
    description VARCHAR(255)                DEFAULT NULL,
    created_at  TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    created_by  VARCHAR(255)    NOT NULL    DEFAULT 'system',
    updated_at  TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    updated_by  VARCHAR(255)    NOT NULL    DEFAULT 'system',
    deleted_at  TIMESTAMPTZ                 DEFAULT NULL,

    CONSTRAINT pk_features PRIMARY KEY (id)
);

COMMENT ON TABLE  features     IS 'Application capabilities checked by RequireFeature(). key is the stable identifier.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_features_key_active
    ON features (key) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_features_updated_at
    BEFORE UPDATE ON features
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------------------------------------------
-- user_roles  (users ↔ roles)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
    user_id     VARCHAR(36)     NOT NULL,
    role_id     VARCHAR(36)     NOT NULL,
    assigned_at TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    assigned_by VARCHAR(255)    NOT NULL    DEFAULT 'system',

    CONSTRAINT pk_user_roles      PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id)
        REFERENCES roles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles (role_id);

-- ----------------------------------------------------------
-- role_features  (roles ↔ features — permission assignment)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS role_features (
    role_id     VARCHAR(36)     NOT NULL,
    feature_id  VARCHAR(36)     NOT NULL,
    assigned_at TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    assigned_by VARCHAR(255)    NOT NULL    DEFAULT 'system',

    CONSTRAINT pk_role_features         PRIMARY KEY (role_id, feature_id),
    CONSTRAINT fk_role_features_role    FOREIGN KEY (role_id)
        REFERENCES roles(id) ON DELETE CASCADE,
    CONSTRAINT fk_role_features_feature FOREIGN KEY (feature_id)
        REFERENCES features(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_role_features_feature ON role_features (feature_id);

-- ----------------------------------------------------------
-- sessions  (one row per login; refresh token hash rotates in place)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
    id                 VARCHAR(36)     NOT NULL,
    user_id            VARCHAR(36)     NOT NULL,
    refresh_token_hash VARCHAR(64)     NOT NULL,
    refresh_expires_at TIMESTAMPTZ     NOT NULL,
    revoked_at         TIMESTAMPTZ                 DEFAULT NULL,
    user_agent         VARCHAR(500)                DEFAULT NULL,
    ip_address         VARCHAR(64)                 DEFAULT NULL,
    created_at         TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,
    last_used_at       TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_sessions          PRIMARY KEY (id),
    CONSTRAINT uq_sessions_rt_hash  UNIQUE (refresh_token_hash),
    CONSTRAINT fk_sessions_user     FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

COMMENT ON TABLE  sessions                    IS 'Login sessions. id is embedded in the access token (sid); revoke to invalidate.';
COMMENT ON COLUMN sessions.refresh_token_hash IS 'SHA-256 of the current refresh token. Rotates on every refresh. Never plaintext.';

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- ----------------------------------------------------------
-- password_reset_tokens  (single-use, expiring)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id         VARCHAR(36)     NOT NULL,
    user_id    VARCHAR(36)     NOT NULL,
    token_hash VARCHAR(64)     NOT NULL,
    expires_at TIMESTAMPTZ     NOT NULL,
    used_at    TIMESTAMPTZ                 DEFAULT NULL,
    created_at TIMESTAMPTZ     NOT NULL    DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_password_reset_tokens         PRIMARY KEY (id),
    CONSTRAINT uq_password_reset_tokens_hash    UNIQUE (token_hash),
    CONSTRAINT fk_password_reset_tokens_user    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

COMMENT ON TABLE password_reset_tokens IS 'Single-use, expiring password reset tokens. SHA-256 hash only.';

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens (user_id);
