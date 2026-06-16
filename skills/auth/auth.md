# auth-rbac-module-skills.md

# Module Name

Authentication, Authorization, RBAC & Permission Management

---

# Objective

Build a production-grade Authentication and Authorization system that supports:

* JWT Authentication
* Refresh Token Authentication
* Session Revocation
* Role-Based Access Control (RBAC)
* Feature-Based Authorization
* User Management

The implementation must be secure, scalable, loosely coupled, and extensible.

---

# Version Scope

## V1

Included:

* User Management
* Login
* Logout
* Password Reset
* Change Password
* User Profile
* JWT Authentication
* Refresh Tokens
* Session Revocation
* Account Lockout
* RBAC
* Feature Permissions
* Role Management
* User Metadata
* User Registration 

Note :- Admin will be created by updating the db at first user will be created as a normal user then user will be upgraded to admin user by quering the db for now make 
aditya as admin with creds aditya:aditya

Excluded:

* MFA
* SAML
* OIDC

---

# Authentication Module

Password must never be hardcoded.

---

## Authentication Features

### Login

Requirements:

* Username or Email Login
* Password Validation
* Account Status Validation
* Account Lock Validation
* JWT Access Token Generation
* Refresh Token Generation

---

### Logout

Requirements:

* Access Token Revocation
* Refresh Token Revocation
* Session Invalidation

After logout:

```text
Access Token -> Invalid
Refresh Token -> Invalid
```

Token reuse must be denied.

---

### Token Refresh

Requirements:

* Validate Refresh Token
* Issue New Access Token
* Rotate Refresh Token
* Revoke Previous Refresh Token

---

### Password Reset

Features:

* Forgot Password
* Reset Password

Requirements:

* Secure Reset Token
* Expiry
* Single Use

After password reset:

* Revoke All Sessions
* Revoke All Refresh Tokens

---

### Change Password

Requirements:

* Verify Current Password
* Enforce Password Policy
* Revoke Existing Sessions

---

### Account Lockout

Requirements:

* Track Failed Logins
* Configurable Threshold
* Configurable Lockout Duration

Protect Against:

* Brute Force
* Credential Stuffing
* Password Spraying

---

# Session Management

Authentication is stateless.

Use:

* JWT Access Token
* Refresh Token

Do not use:

* Server-side session storage

Requirements:

## Access Token

Purpose:

* API Authentication

Expiry:

* Production: 1 Hour
* Stage/Test: 24 Hours

Configurable via environment variables.

---

## Refresh Token

Purpose:

* Token Renewal

Expiry:

* 72 Hours

Requirements:

* Rotating Refresh Tokens
* Refresh Token Revocation
* Refresh Token Hash Storage

Never store refresh tokens in plaintext.

---

## Session Revocation

Support:

* Logout Current Session
* Logout All Sessions
* Password Reset Revocation

---

# User Management Module

## User Operations

* View User
* Update User
* Disable User
* Enable User

---

## User Profile

Features:

* View Profile
* Update Profile

Editable:

* First Name
* Last Name
* Profile Metadata

Non-Editable:

* Roles
* Permissions
* System Fields

---

# User Metadata

Purpose:

Store custom attributes.

Examples:

* Department
* Team
* Employee ID
* Cost Center

Operations:

* View Metadata
* Update Metadata

Metadata must support future extensibility.

---

# Role Module

## System Roles

SUPER_ADMIN

TENANT_ADMIN

USER

AUDITOR

---

## Role Management

Operations:

* Create Role
* Update Role
* Delete Role
* View Role
* List Roles

---

## User Role Management

Operations:

* Assign Role To User
* Remove Role From User
* View User Roles

Rules:

* User may have multiple roles.
* Role assignment requires authorization.

---

# Feature Module

A Feature represents an application capability.

Examples:

PROJECT_CREATE

PROJECT_VIEW

PROJECT_UPDATE

PROJECT_DELETE

SCAN_CREATE

SCAN_RUN

SCAN_CANCEL

SCAN_VIEW

VULN_VIEW

VULN_TRIAGE

REPORT_GENERATE

USER_CREATE

GROUP_CREATE

---

# Feature Management

Operations:

* Create Feature
* Update Feature
* Delete Feature
* View Feature
* List Features

---

# Authorization Model

## V1 Authorization Flow

JWT
↓
User
↓
Roles
↓
Features
↓
Allow / Deny

---

# Authorization Rules

Every protected endpoint must:

1. Validate JWT
2. Resolve User
3. Resolve Roles
4. Resolve Features
5. Evaluate Permission

If permission missing:

```text
403 Forbidden
```

---

# Permission Assignment

Operations:

* Assign Feature To Role
* Remove Feature From Role
* View Role Features

---

# Authorization Middleware

Must support:

RequireAuthentication()

RequireRole()

RequireFeature()

Examples:

```text
RequireFeature(PROJECT_CREATE)

RequireFeature(SCAN_RUN)

RequireFeature(USER_CREATE)
```

---

# Security Requirements

Mandatory:

* JWT Validation
* Refresh Token Rotation
* Session Revocation
* Password Hashing
* Account Lockout
* Rate Limiting
* Input Validation
* Output Encoding
* Audit Logging

---

# Password Security

Preferred:

* Argon2id

Acceptable:

* bcrypt

Never:

* Plaintext Passwords
* Reversible Encryption
* MD5
* SHA1

---

# Audit Logging

Log:

* Login Success
* Login Failure
* Logout
* Password Reset
* Password Change
* Role Assignment
* Role Removal
* Feature Assignment
* Feature Removal

Never Log:

* Passwords
* Tokens
* Secrets

---

# Folder Ownership

Authentication logic belongs in:

```text
auth/
```

Role management belongs in:

```text
role/
```

Permission management belongs in:

```text
permission/
```

User management belongs in:

```text
user/
```

Each module must contain:

```text
controllers/
services/
dao/
routes/
validators/
types/
interfaces/
```

---

# AI Agent Instructions

When implementing this module:

1. Use JWT authentication.
2. Use refresh token rotation.
3. Revoke tokens on logout.
4. Revoke sessions on password reset.
5. Implement RBAC using Roles and Features.
6. Never hardcode credentials.
7. Use Argon2id or bcrypt.
8. Store refresh token hashes only.
9. Generate production-ready code.
10. Keep modules loosely coupled.
11. Follow Controller → Service → DAO architecture.
12. Implement audit logging.
13. Implement account lockout.
14. Design for future MFA, SAML, and OIDC integration.
15. Build with future multi-tenant support in mind.
