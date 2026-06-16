# Secure Coding Standards

## Input Validation

Apply validation in this order:

1. Canonicalization (normalize encoding and representations) 
2. Type Validation
3. Length Validation
4. Format Validation
5. Allowlist Validation
6. Business Validation

Never trust:

* Headers
* Cookies
* Query Parameters
* Path Parameters
* Request Bodies
* File Uploads

Prefer:

* Strong typing
* Schema validation
* Allowlists

Avoid:

* Blacklist-only validation
* Regex as the sole validation mechanism

---

## Output Handling

Always:

* Encode output
* Sanitize user-generated content
* Escape context-specific characters

Protect against:

* XSS
* HTML Injection
* CSS Injection
* JavaScript Injection
* Template Injection

---

## Database Security

Required:

* Parameterized Queries
* Use ORM parameter binding features

Prevent:

* SQL Injection
* NoSQL Injection
* Query Manipulation
* Mass Assignment

Never:

* Build SQL through string concatenation
* Log sensitive records

---

## File Upload Security

Validate:

* Extension Allowlist
* MIME Type Allowlist
* Magic Bytes
* File Size
* Filename

Protect against:

* Path Traversal
* ZIP Bombs
* Double Extensions
* Polyglot Files
* Upload-based RCE

Require:

* Malware Scanning with disable feature for dev
* Storage Isolation
* Upload Quotas

---

## Logging and Auditing

Use structured logging.

Requirements:

* Appropriate use of INFO, WARN, ERROR, DEBUG, and TRACE levels
* Correlation IDs for request tracing
* Security-relevant events should be auditable
* Consistent log structure across the application

Never Log:

* Passwords
* Tokens
* Secrets
* Session IDs
* Sensitive Personal Data

Mask:

* Email Addresses
* Phone Numbers
* Personal Data

---

## Error Handling

Use centralized error handling.

Requirements:

* Type-based exceptions
* Standardized error responses
* Consistent error codes
* Generic user-facing error messages

Never Expose:

* Stack Traces
* SQL Errors
* Internal Paths
* Source Code Details

Detailed diagnostics belong only in logs.