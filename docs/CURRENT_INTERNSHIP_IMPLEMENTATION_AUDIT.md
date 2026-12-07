# PMRG Internship Backend — Current Implementation Audit & Functional Verification

**Audit Date:** 2026-12-04  
**Scope:** Strictly read-only inspection & local verification of `backend/`, `docs/`, `src/`, and local Docker PostgreSQL  
**Verdict:** **READY WITH EXPLICIT LIMITATIONS**

---

## 1. Executive Summary

The PMRG Solution Platform has completed **Phase 0** (architecture & requirements), **Phase 0.1** (backend-only scope alignment), **Phase 1 & 1.1** (Go modular monolith foundation & local Docker infrastructure), and the **local implementation of Phase 2** (identity, authentication, RBAC, MFA `aal2` enforcement, CSRF, session revocation, consent, and privacy requests).

### Key Findings
- **What is functional today:** The Go backend (`backend/`) compiles cleanly, passes `gofmt`, `go mod verify`, `go vet`, `govulncheck` (0 vulnerabilities), 19 unit tests, and 3 Testcontainers PostgreSQL integration tests. It provides `/health`, `/ready`, `/api/v1/health`, `/api/v1/ready`, and 15 `/api/v1/auth/*`, `/api/v1/privacy/*`, and `/api/v1/admin/users/*` endpoints backed by 7 application tables in PostgreSQL schema `pmrg` (plus `schema_migrations`).
- **Critical implementation gaps:**
  1. **No internship domain modules exist yet:** Phases 3–6 (`programme`, `scheduling`, `documents`, `onboarding`, `finance`, `internship`, `notifications` / outbox worker) are **NOT IMPLEMENTED**. `POST /api/v1/auth/register` is documented in [API_CONTRACTS.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/API_CONTRACTS.md#L65) but is **not registered** in the Chi router.
  2. **Local Docker `pmrg_dev` database is behind migrations:** `pmrg-postgres` (`pmrg_dev`) currently has `pmrg.schema_migrations` at **version 2** (`audit_logs` only); migration `000003_identity_and_consent` has not been applied to `pmrg_dev` (though it passes cleanly in disposable PostgreSQL / Testcontainers).
  3. **Standalone `cmd/api` with `local_test` has no seeded users:** `cmd/api/main.go` initializes `LocalTestProvider` with an empty in-memory user map and has no `/auth/register` endpoint, so authenticated flows can only be exercised via integration tests (`Setup` seeding) unless a dev seed or Phase 3 registration is added.
  4. **Zero frontend-to-backend integration:** All `src/` routes remain 100% client-side (`localStorage`, React `useState`, hardcoded `TECHNICAL_TRACKS`, and `INITIAL_SAMPLE_STUDENTS`), with `node_modules` not installed locally.
  5. **Hosted Supabase unverified:** Live Supabase Auth, JWKS, TOTP MFA, and Private Storage remain **BLOCKED BY EXTERNAL DEPENDENCY** (credentials unavailable); `SupabaseProvider` is verified only against a local `httptest` mock server.

---

## 2. Actual Phase Completion Status

| Phase | Documented Status (`IMPLEMENTATION_PLAN.md`) | Verified Actual Status | Evidence & Discrepancies |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Complete | **Complete** | 12 architecture/requirements docs in `docs/` + `AGENTS.md`. |
| **Phase 0.1** | Complete | **Complete** | `BACKEND_SCOPE.md`, `FRONTEND_ISSUE_REGISTER.md`, `FRONTEND_INTEGRATION_GUIDE.md`, `INTEGRATION_HANDOVER.md`. |
| **Phase 1 & 1.1** | Complete | **Complete (Local)** | `cmd/api`, `cmd/worker` skeleton, Chi router, `pgx/v5`, `sqlc`, `golang-migrate`, Docker Compose (`pmrg-postgres`, `pmrg-pgadmin`, `pmrg-mailpit` running; `clamav` optional `--profile security` not started). |
| **Phase 2** | Local Implementation Complete — Hosted Supabase Verification Pending | **Partially Complete (Code & Tests Pass; `pmrg_dev` DB at v2; Register Missing)** | `identity` module, `local_test` & `supabase` adapters, `JWTVerifier`, `000003` migration, unit + Testcontainers tests pass. **Discrepancy:** `POST /api/v1/auth/register` is listed in `API_CONTRACTS.md` under Auth but deferred to Phase 3; `pmrg_dev` container is still at migration v2. |
| **Phase 3** | Pending (`BIZ-01..04`, `BIZ-09`) | **Not Implemented** | Zero code/tables for `cohorts`, `tracks`, `programme_faqs`, `interview_*`, `stored_files`, `outbox_events`, ClamAV worker. |
| **Phase 4** | Pending (`BIZ-03`, `BIZ-14`) | **Not Implemented** | Zero code/tables for `student_profiles`, `enrollments`, `email_provisioning_jobs`, `/admin/students/*`. |
| **Phase 5** | Pending (`BIZ-05..07`, `BIZ-09`, `BIZ-11`) | **Not Implemented** | Zero code/tables for `coupons`, `pricing_snapshots`, `installments`, `payment_attempts`, `refunds`, `invoice_sequences`. |
| **Phase 6** | Pending (`BIZ-08`, `BIZ-10..12`) | **Not Implemented** | Zero code/tables for `attendance_records`, `weekly_work_logs`, `rubric_*`, `evaluations`, `stipend_payouts`, `issued_credentials`. |
| **Phase 7** | Pending | **Not Implemented** | OpenAPI 3.1 (`backend/api/openapi.yaml`) currently covers only Phase 1 & Phase 2 endpoints (19 paths). |
| **Phase 8** | Pending | **Not Implemented** | Hosted Supabase staging, load tests, and DPDP erasure dry-runs not yet started. |

---

## 3. Backend Implementation Inventory

| Component | Implementation status | Source files | Verification evidence | Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Application bootstrap & config** | IMPLEMENTED AND VERIFIED | `backend/cmd/api/main.go`, `backend/cmd/worker/main.go`, `backend/internal/platform/config/config.go` | `TestLoadFromLookup_*`, `TestConfig_RedactsSecretsInLogs`, `TestLoadFromLookup_AuthProviderSafeguards` pass; `cmd/api` started live on `:18080`. | `cmd/worker` is a shutdown-only skeleton; `cmd/api` does not seed `LocalTestProvider` users in `local` mode. |
| **HTTP server & routing** | IMPLEMENTED AND VERIFIED | `backend/internal/platform/httpserver/server.go`, `backend/internal/platform/httpserver/response.go`, `backend/internal/platform/middleware/middleware.go` | `TestRequestIDMiddleware`, `TestRecoverer_SanitizesPanic`, `TestMaxBodySizeMiddleware`, `TestCORS_Restrictive`, `TestRealIP_TrustedProxies`, `TestNotFoundEnvelope` pass. | Only Phase 1–2 routes are mounted. |
| **PostgreSQL connection management** | IMPLEMENTED AND VERIFIED | `backend/internal/platform/database/pool.go`, `backend/internal/platform/database/db/*.go` | `pgxpool` connects as `pmrg_app` with query/connect timeouts; verified in live `/ready` and Testcontainers tests. | None for current scope. |
| **Database migrations** | IMPLEMENTED AND VERIFIED | `backend/migrations/000001_foundation_schema.*`, `000002_audit_logs.*`, `000003_identity_and_consent.*` | Verified `migrate/migrate:v4.19.1` up on disposable PG (`1/u`, `2/u`, `3/u`) and `TestFoundation_MigrationsRolesRLSAndAudit`. | Local `pmrg_dev` container is currently at version 2 (needs `migrate.ps1 up`). |
| **Health & readiness endpoints** | IMPLEMENTED AND VERIFIED | `backend/internal/platform/httpserver/server.go` | `TestHealthEndpoint_IndependentOfDB`, `TestReadyEndpoint_ReadyAndUnavailable`; live `GET /health`, `/ready`, `/api/v1/health`, `/api/v1/ready` returned `200 OK`. | `/ready` checks PG pool + `pmrg.audit_logs`; does not yet check JWKS reachability when `AUTH_PROVIDER=supabase`. |
| **Authentication & registration** | PARTIALLY IMPLEMENTED | `backend/internal/modules/identity/handlers.go`, `service.go`, `auth/local_test_provider.go`, `auth/supabase.go` | `TestIdentity_DualEmailRBACMFACSRFRevocationAndConsent` verifies login, refresh, logout, email verify, dual-email alias (`ARCH-02`), compensating rollback (`ARCH-03`). | **`POST /api/v1/auth/register` is NOT IMPLEMENTED** (deferred to Phase 3). `LocalTestProvider` is in-memory/ephemeral; `SupabaseProvider` only tested via HTTP mock. |
| **Identity management** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/service.go`, `backend/db/queries/identity.sql` | `ProvisionIdentity`, `ResolveLoginEmail`, `UpdateUserStatus`, `GrantRole`, `RevokeRole` verified in Testcontainers integration tests. | `ProvisionIdentity` is an internal Go service method, not yet exposed via `/auth/register` or `/admin/students`. |
| **JWT & JWKS validation** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/auth/jwt.go` | `TestJWTVerifier_ValidAndInvalidTokens` (10 subtests: `ES256`/`RS256`, rejects `HS256`/`none`, wrong iss/aud, expired, non-UUID sub, bad AAL) & `TestRemoteJWKS_CachingAndBoundedRefresh` pass. | Live Supabase JWKS endpoint not yet tested (`BLOCKED BY EXTERNAL DEPENDENCY`). |
| **Session management** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/service.go`, `handlers.go`, `middleware.go` | `HttpOnly` `pmrg_access` & `pmrg_refresh` cookies, `pmrg.user_sessions` + `tokens_valid_after` same-second revocation (`ARCH-05`) verified in integration tests. | Refresh/logout/password-reset rely on `LocalTestProvider` locally. |
| **CSRF protection** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/middleware.go` | `RequireCSRF` double-submit (`pmrg_csrf` + `X-CSRF-Token`) + `Origin` check verified (`403` when missing, `200`/`201` when present). | Applies to `/auth/refresh`, `/auth/*` authed group, `/privacy/*`, `/admin/*`. |
| **Role-based access control (RBAC)** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/middleware.go`, `service.go` | `TestRequireRolesAndMFA` + integration tests verify DB-backed `student`/`mentor`/`hr`/`admin` checks (`403 FORBIDDEN`) and self-action protection (`403`). | Only `/admin/users/{userId}/roles*`, `/status`, and `/auth/mfa/enroll` currently use role guards. |
| **Permission enforcement (IDOR / scoping)** | PARTIALLY IMPLEMENTED | `backend/internal/modules/identity/service.go` | Privacy consents/requests are scoped to `actor.UserID`; admin user endpoints require `admin` + `aal2`. | Domain-level mentor scoping & dossier redaction not yet implemented (Phase 4+). |
| **MFA (`aal2`)** | SIMULATED / MOCKED | `backend/internal/modules/identity/handlers.go`, `middleware.go`, `auth/local_test_provider.go`, `auth/supabase.go` | `RequireMFA_AAL2` verified (`403 MFA_REQUIRED` at `aal1`, `200` after `local_test` enroll+verify -> `aal2`). | `local_test` simulates TOTP with static code; real Supabase TOTP MFA unverified. |
| **Consent & privacy management** | IMPLEMENTED AND VERIFIED | `backend/internal/modules/identity/handlers.go`, `service.go`, `migrations/000003_identity_and_consent.up.sql` | `POST/GET /api/v1/privacy/consents` and `/requests` verified; DB rejects `UPDATE`/`DELETE` on `consent_records` for `pmrg_app` (`ARCH-06`). | Admin privacy-request review/resolution endpoints (`PATCH /api/v1/admin/privacy-requests/{id}`) not yet implemented. |
| **Audit logging** | IMPLEMENTED AND VERIFIED | `backend/migrations/000002_audit_logs.up.sql`, `backend/internal/modules/identity/service.go` | `pmrg.audit_logs` RLS + `SELECT, INSERT` only for `pmrg_app` verified; login, logout, role grant/revoke, status update, consent, privacy request write audit rows. | `GET /api/v1/admin/audit-logs` read endpoint not yet implemented. |
| **Internship programme management** | NOT IMPLEMENTED | — | None | Planned for Phase 3 (`cohorts`, `tracks`, `programme_faqs`, `/public/programme`). |
| **Candidate profiles** | NOT IMPLEMENTED | — | None | Planned for Phase 4 (`student_profiles`, `/student/profile`). |
| **Internship applications & scheduling** | NOT IMPLEMENTED | — | None | Planned for Phase 3 (`interview_days`, `interview_slots`, `interview_bookings`, `/public/slots`, `/student/bookings`). |
| **Document uploads & storage** | NOT IMPLEMENTED | — | None | Planned for Phase 3 (`stored_files`, Supabase Storage, ClamAV). |
| **Admin operations (students/cohorts/finance)** | NOT IMPLEMENTED | — | None | Only `/admin/users/{userId}/roles*` & `/status` exist; `/admin/students*`, `/admin/slots*`, `/admin/coupons*` not implemented. |
| **Screening, selection & onboarding** | NOT IMPLEMENTED | — | None | Planned for Phases 3–4 (`enrollments`, `email_provisioning_jobs`). |
| **Attendance & work logs** | NOT IMPLEMENTED | — | None | Planned for Phase 6 (`attendance_records`, `weekly_work_logs`). |
| **Evaluation & appeals** | NOT IMPLEMENTED | — | None | Planned for Phase 6 (`rubric_*`, `evaluations`, `evaluation_appeals`). |
| **Stipend management & payments** | NOT IMPLEMENTED | — | None | Planned for Phases 5–6 (`installments`, `payment_attempts`, `refunds`, `stipend_payouts`). |
| **Certificates & internship completion** | NOT IMPLEMENTED | — | None | Planned for Phase 6 (`issued_credentials`). |

---

## 4. Complete API Inventory

Discovered directly from [server.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/platform/httpserver/server.go#L80-L92) and [handlers.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/handlers.go#L19-L60).

### 4.1 Registered Backend Endpoints (19 Total)

| HTTP method | Endpoint | Purpose | Authentication | Required role | Implementation status | Test result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Root liveness probe | Public | None | IMPLEMENTED AND VERIFIED | Unit test PASS; Live `200 OK` |
| `GET` | `/ready` | Root DB readiness probe | Public | None | IMPLEMENTED AND VERIFIED | Unit test PASS; Live `200 OK` |
| `GET` | `/api/v1/health` | API v1 liveness probe | Public | None | IMPLEMENTED AND VERIFIED | Live `200 OK` |
| `GET` | `/api/v1/ready` | API v1 DB readiness probe | Public | None | IMPLEMENTED AND VERIFIED | Live `200 OK` |
| `POST` | `/api/v1/auth/login` | Dual-email login, sets `HttpOnly` + CSRF cookies | Public + RateLimit | None | IMPLEMENTED AND VERIFIED | Integration PASS (`200`/`401`/`503`); Live `401` |
| `POST` | `/api/v1/auth/refresh` | Rotate session tokens | Refresh cookie + CSRF | None | IMPLEMENTED AND VERIFIED | Code verified (`local_test`/Supabase) |
| `POST` | `/api/v1/auth/verify-email` | Verify signup/OTP token & activate user | Public + RateLimit | None | IMPLEMENTED AND VERIFIED | Code verified (`local_test`/Supabase) |
| `POST` | `/api/v1/auth/resend-verification` | Anti-enumeration verification resend | Public + RateLimit | None | IMPLEMENTED AND VERIFIED | Live `202 Accepted` |
| `POST` | `/api/v1/auth/forgot-password` | Anti-enumeration password recovery | Public + RateLimit | None | IMPLEMENTED AND VERIFIED | Live `202 Accepted` |
| `GET` | `/api/v1/auth/me` | Current user, DB roles, AAL | Cookie / Bearer (`RequireAuth`) | Any authenticated | IMPLEMENTED AND VERIFIED | Integration PASS (`200`/`401`); Live `401` |
| `POST` | `/api/v1/auth/logout` | Revoke session(s) & clear cookies | `RequireAuth` + CSRF | Any authenticated | IMPLEMENTED AND VERIFIED | Integration PASS (`200`) |
| `POST` | `/api/v1/auth/reset-password` | Update password & bump `tokens_valid_after` | `RequireAuth` + CSRF | Any authenticated | IMPLEMENTED AND VERIFIED | Code verified (`local_test`/Supabase) |
| `POST` | `/api/v1/auth/mfa/enroll` | Enroll TOTP MFA factor | `RequireAuth` + CSRF | `mentor`, `hr`, `admin` | SIMULATED / MOCKED | Integration PASS (`200` via `local_test`) |
| `POST` | `/api/v1/auth/mfa/verify` | Verify TOTP code & upgrade to `aal2` | `RequireAuth` + CSRF | Any authenticated | SIMULATED / MOCKED | Integration PASS (`200` via `local_test`) |
| `GET` | `/api/v1/privacy/consents` | List actor's append-only consent records | `RequireAuth` | Any authenticated | IMPLEMENTED AND VERIFIED | Live `401` unauthenticated |
| `POST` | `/api/v1/privacy/consents` | Append consent grant/withdrawal | `RequireAuth` + CSRF | Any authenticated | IMPLEMENTED AND VERIFIED | Integration PASS (`201`, `403` w/o CSRF) |
| `GET` | `/api/v1/privacy/requests` | List actor's DPDP privacy requests | `RequireAuth` | Any authenticated | IMPLEMENTED AND VERIFIED | Code verified |
| `POST` | `/api/v1/privacy/requests` | Submit DPDP access/erasure/grievance request | `RequireAuth` + CSRF | Any authenticated | IMPLEMENTED AND VERIFIED | Code verified |
| `POST` | `/api/v1/admin/users/{userId}/roles` | Grant role (`student`/`mentor`/`hr`/`admin`) | `RequireAuth` + CSRF + `aal2` | `admin` | IMPLEMENTED AND VERIFIED | Integration PASS (`200`, `403` w/o `aal2`) |
| `DELETE` | `/api/v1/admin/users/{userId}/roles/{role}` | Revoke role (blocks self-revoke) | `RequireAuth` + CSRF + `aal2` | `admin` | IMPLEMENTED AND VERIFIED | Integration PASS (`403` self-revoke) |
| `PATCH` | `/api/v1/admin/users/{userId}/status` | Update user status (revokes sessions on suspend) | `RequireAuth` + CSRF + `aal2` | `admin` | IMPLEMENTED AND VERIFIED | Integration PASS (`200`); Live `401` |

*(Note: `/health` and `/ready` are mounted at both root and `/api/v1`, yielding 19 distinct path registrations in Chi and `openapi.yaml`, or 21 route entries counting root vs `/api/v1` probes separately.)*

### 4.2 Classification Summary
- **Working & PostgreSQL-backed:** All 19 registered paths are backed by PostgreSQL (`pmrg_app`) for persistence, session revocation, RBAC, consent, and audit logging.
- **Simulated / External Provider:** Auth token issuance & MFA verification use `LocalTestProvider` locally and require Supabase Auth (`AUTH_PROVIDER=supabase`) in staging/production.
- **Placeholder endpoints:** None (no stubbed 200-OK domain handlers exist).
- **Missing authorization checks:** None observed on implemented routes; `RequireAuth`, `RequireRoles`, `RequireMFA_AAL2`, and `RequireCSRF` are enforced server-side.
- **Documented endpoints NOT in router:** `POST /api/v1/auth/register`, all `/api/v1/public/*` (`programme`, `slots`, `contact`, `newsletter`), all `/api/v1/files/*`, all `/api/v1/student/*`, all `/api/v1/staff/*`, all `/api/v1/payments/*`, `/api/v1/webhooks/payments/{provider}`, and all remaining `/api/v1/admin/*` endpoints (`students`, `slots`, `bookings`, `evaluations`, `appeals`, `installments`, `coupons`, `stipends`, `credentials`, `audit-logs`, `privacy-requests`).

---

## 5. Local Database Verification

### 5.1 Environment Status
- **Docker Compose Stack:** `pmrg-postgres` (`postgres:16-alpine` on `127.0.0.1:5433`), `pmrg-pgadmin` (`127.0.0.1:5050`), and `pmrg-mailpit` (`127.0.0.1:1025` / `:8025`) are running and healthy. `pmrg-clamav` (`security` profile) is not running.
- **Existing `pmrg_dev` Database Finding:** Read-only inspection of `pmrg_dev` showed `pmrg.schema_migrations` at **`version = 2, dirty = f`**, containing only `pmrg.audit_logs` (0 rows) and `pmrg.schema_migrations`. Migration `000003_identity_and_consent` has **not** been applied to `pmrg_dev`.
- **Isolated Disposable Verification:** To preserve `pmrg_dev`, a disposable `postgres:16-alpine` container (`pmrg-audit-pg` on `127.0.0.1:15444`) was initialized with `01-init-roles.sh` and migrated via `migrate/migrate:v4.19.1` (`1/u`, `2/u`, `3/u`), then removed cleanly.

### 5.2 Roles, RLS & Permissions Verified
- **Roles:** `pmrg_migrator` (`NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOBYPASSRLS`) owns `pmrg`; `pmrg_app` (`NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOBYPASSRLS`) has `USAGE` on `pmrg` and **`SELECT, INSERT` only** on `audit_logs` and `consent_records` (no `UPDATE`/`DELETE`).
- **RLS:** Enabled (`rowsecurity = t`) on all 7 application tables (`app_users`, `audit_logs`, `consent_records`, `privacy_requests`, `user_emails`, `user_roles`, `user_sessions`), with zero policies for `PUBLIC`, `anon`, or `authenticated`.

### 5.3 Actual Implemented Schema vs. Planned 42-Table Schema

| Category | Implemented Tables (7 + `schema_migrations`) | Planned / Not Yet Implemented (35 tables per `DATABASE_SCHEMA.md`) |
| :--- | :--- | :--- |
| **Identity & Access** | `app_users`, `user_roles`, `user_emails`, `user_sessions` | — |
| **Audit & DPDP** | `audit_logs`, `consent_records`, `privacy_requests` | — |
| **Programme Config** | — | `cohorts`, `programme_faqs`, `tracks` |
| **Files & Profiles** | — | `stored_files`, `student_profiles`, `enrollments`, `enrollment_tracks` |
| **Scheduling** | — | `interview_days`, `interview_slots`, `interview_bookings` |
| **Internship Ops** | — | `attendance_records`, `weekly_work_logs`, `rubric_versions`, `rubric_criteria`, `evaluations`, `evaluation_scores`, `evaluation_appeals`, `milestones`, `enrollment_milestones` |
| **Finance & Credentials** | — | `coupons`, `pricing_snapshots`, `installments`, `coupon_redemptions`, `payment_attempts`, `refunds`, `invoice_sequences`, `stipend_payouts`, `issued_credentials` |
| **Async & Corporate** | — | `email_provisioning_jobs`, `notifications`, `notification_deliveries`, `outbox_events`, `webhook_events`, `idempotency_records`, `contact_inquiries`, `newsletter_subscriptions` |

**Verified Foreign Keys (7):** `consent_records.user_id -> app_users.id`, `privacy_requests.user_id -> app_users.id`, `privacy_requests.handled_by -> app_users.id`, `user_emails.user_id -> app_users.id`, `user_roles.user_id -> app_users.id`, `user_roles.granted_by -> app_users.id`, `user_sessions.user_id -> app_users.id`.  
**Verified Indexes:** 22 indexes across the 8 `pmrg` tables (including unique partial indexes `uq_user_roles_active` and `uq_user_emails_user_type`).

---

## 6. Test Execution Results

All checks executed on 2026-12-04 against the unmodified repository:

| Check | Command | Passed | Failed | Skipped | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Formatting** | `gofmt -l .` | Pass (0 diffs) | 0 | 0 | Clean |
| **Module Integrity** | `go mod verify` | Pass | 0 | 0 | `all modules verified` |
| **Static Analysis** | `go vet ./...` | Pass | 0 | 0 | Clean |
| **Build** | `go build ./...` | Pass | 0 | 0 | `cmd/api`, `cmd/worker`, all packages |
| **Vulnerability Scan** | `govulncheck ./...` | Pass | 0 | 0 | `No vulnerabilities found.` |
| **Unit Tests** | `go test -v -count=1 ./...` | **19** | **0** | **0** | `identity` (2), `identity/auth` (3), `config` (6), `httpserver` (8) |
| **Integration Tests** | `go test -v -tags=integration -count=1 ./tests/integration/...` | **3** | **0** | **0** | Real `postgres:16-alpine` via Testcontainers |
| **Live API Smoke Test** | `cmd/api` on `127.0.0.1:18080` vs disposable PG | **11/11** | **0** | **0** | `/health` 200, `/ready` 200, `/api/v1/health` 200, `/api/v1/ready` 200, `/auth/me` 401, `/auth/login` 401, `/auth/resend-verification` 202, `/auth/forgot-password` 202, `/privacy/consents` 401, `/admin/users/.../status` 401, `/public/programme` 404 |

---

## 7. Frontend-to-Backend Compatibility Matrix

Inspection of `src/` confirms **zero integration** with the Go backend (`/api/v1/*`). No Next.js API routes exist (`src/app/api/` does not exist). `node_modules` is not installed locally.

| Frontend route | UI feature | Existing data source | Matching Go API | Integration status | Demo readiness |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/internship` | Programme overview, tracks, FAQs, fees | Hardcoded `TECHNICAL_TRACKS`, `PROGRAMME_METRICS` (`src/lib/internship-data.ts`) | `GET /api/v1/public/programme` (**NOT IMPLEMENTED**) | Not Integrated | Visual/Static Demo Only |
| `/register` | 3-step signup, track select, Base64 resume, slot picker | `localStorage` (`auth-context.tsx`), `TECHNICAL_TRACKS` | `POST /api/v1/auth/register`, `GET /api/v1/public/slots` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/login` | Email/password login + Demo Student / Demo Admin buttons | `localStorage` (`DEMO_PROFILE`, `pmrg_user_role_v1`) | `POST /api/v1/auth/login` (**IMPLEMENTED**) | Not Integrated (Frontend uses `localStorage`) | Client-Local Mock Only |
| `/verify-email` | 6-digit OTP input | Local `useState` + `setTimeout` redirect | `POST /api/v1/auth/verify-email` (**IMPLEMENTED**) | Not Integrated | Visual Mock Only |
| `/forgot-password` | Password reset request form | Local `useState` (`setSent(true)`) | `POST /api/v1/auth/forgot-password` (**IMPLEMENTED**) | Not Integrated | Visual Mock Only |
| `/dashboard` | Onboarding tracker, `"Simulate Selection"`, milestones, 3D ID card | `localStorage` (`auth-context.tsx`) | `GET /api/v1/student/dashboard` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/profile` | Personal, academic, bank/UPI payout, resume upload | `localStorage` (`auth-context.tsx`) | `GET/PATCH /api/v1/student/profile` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/payments` | Installments, coupons, `PaymentCheckoutModal`, stipends | `localStorage` + simulated modal | `/api/v1/payments/*`, `/student/payments` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/performance` | Month-3 evaluation scorecard, appeals, work logs | `localStorage` (`DEMO_PROFILE`) | `/api/v1/student/evaluations`, `/work-logs` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/admin` | Student CRUD, evaluations, stipends (`stipendPaidMap`) | In-memory `INITIAL_SAMPLE_STUDENTS` (`useState`) | `/api/v1/admin/students*`, `/evaluations*`, `/stipends*` (**NOT IMPLEMENTED**) | Not Integrated | Ephemeral Mock Only |
| `/admin/slots` | Interview days & slot blocking | `localStorage` (`ADMIN_CONFIG_KEY`) | `/api/v1/admin/slots*` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/admin/settings` | Cohort fees, registration toggle, Month-3 cutoff | `localStorage` (`ADMIN_CONFIG_KEY`) | `/api/v1/admin/cohorts*` (**NOT IMPLEMENTED**) | Not Integrated | Client-Local Mock Only |
| `/contact` | Corporate enquiry form | External `https://api.web3forms.com/submit` | `POST /api/v1/public/contact` (**NOT IMPLEMENTED**) | Not Integrated | External Web3Forms |
| Footer (global) | Newsletter subscription | `e.preventDefault()` no-op | `POST /api/v1/public/newsletter` (**NOT IMPLEMENTED**) | Not Integrated | Nonfunctional |

---

## 8. Internship Lifecycle Progress Mapping

Based on [BRD.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/BRD.md#L60-L96), all 15 lifecycle stages are in scope:

```mermaid
flowchart TD
    S1["1. Programme Page (Not Implemented)"] --> S2["2. Candidate Registration (Not Implemented)"]
    S2 --> S3["3. Auth & Identity Verification (Partial / Local)"]
    S3 --> S4["4. Candidate Profile (Not Implemented)"]
    S4 --> S5["5. Application & Track Selection (Not Implemented)"]
    S5 --> S6["6. Document Submission (Not Implemented)"]
    S6 --> S7["7. Slot Booking & Submission (Not Implemented)"]
    S7 --> S8["8. Admin Review (Not Implemented)"]
    S8 --> S9["9. Screening & Selection (Not Implemented)"]
    S9 --> S10["10. Offer / Installment 1 Payment (Not Implemented)"]
    S10 --> S11["11. Onboarding & Company Email (Not Implemented)"]
    S11 --> S12["12. Participation & Tracking (Not Implemented)"]
    S12 --> S13["13. Month-3 Evaluation & Appeals (Not Implemented)"]
    S13 --> S14["14. Stipends & Completion (Not Implemented)"]
    S14 --> S15["15. Certificate & PPO Issuance (Not Implemented)"]

    style S3 fill:#f59e0b,color:#000
    style S1 fill:#64748b,color:#fff
    style S2 fill:#64748b,color:#fff
    style S4 fill:#64748b,color:#fff
    style S5 fill:#64748b,color:#fff
    style S6 fill:#64748b,color:#fff
    style S7 fill:#64748b,color:#fff
    style S8 fill:#64748b,color:#fff
    style S9 fill:#64748b,color:#fff
    style S10 fill:#64748b,color:#fff
    style S11 fill:#64748b,color:#fff
    style S12 fill:#64748b,color:#fff
    style S13 fill:#64748b,color:#fff
    style S14 fill:#64748b,color:#fff
    style S15 fill:#64748b,color:#fff
```

**Exact Lifecycle Point Reached:** We are at **Stage 3 (Authentication & Identity Verification — Backend Core Only)**, prior to Stage 2 (`POST /api/v1/auth/register`) and all Stage 1 / Stages 4–15 internship domain workflows.

| Stage | Backend Status | DB Readiness | API Readiness | Frontend Integration | Verification Status | Remaining Work & Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Programme Page** | Not Implemented | Planned (`cohorts`, `tracks`, `programme_faqs`) | Not Ready | Static `internship-data.ts` | None | Phase 3 + `BIZ-02` |
| **2. Candidate Registration** | Not Implemented | Partial (`app_users` exists; `enrollments` missing) | `POST /auth/register` missing | `localStorage` | None | Phase 3 + `BIZ-01..03` |
| **3. Auth & Identity Verification** | **Partially Implemented** | Ready in `000003` (missing in `pmrg_dev`) | `/auth/login`, `/me`, `/logout`, `/refresh`, `/verify-email`, `/mfa/*` ready | `localStorage` | Unit + Testcontainers PASS (`local_test`) | Hosted Supabase Auth + `pmrg_dev` migrate |
| **4. Candidate Profile** | Not Implemented | Planned (`student_profiles`) | Not Ready | `localStorage` | None | Phase 4 |
| **5–7. Application, Docs, Slot Booking** | Not Implemented | Planned (`stored_files`, `interview_*`) | Not Ready | `localStorage` + Base64 | None | Phase 3 + ClamAV + Supabase Storage + `BIZ-04`, `BIZ-09` |
| **8–11. Admin Review, Selection, Payment, Onboarding** | Not Implemented | Planned (`enrollments`, `installments`, `email_provisioning_jobs`) | Not Ready | Ephemeral `useState` + mock modal | None | Phases 4–5 + `BIZ-05..07`, `BIZ-09`, `BIZ-14` |
| **12–15. Tracking, Evaluation, Stipends, Certificates** | Not Implemented | Planned (`attendance_records`, `evaluations`, `stipend_payouts`, `issued_credentials`) | Not Ready | `localStorage` / `useState` | None | Phase 6 + `BIZ-08`, `BIZ-10..12` |

---

## 9. Current Demonstration Instructions

### A. Backend Demonstration Available Today

1. **Start local Docker services:**
   ```powershell
   docker compose -f backend/docker-compose.yml up -d
   ```
2. **Apply all migrations (`000001..000003`) to `pmrg_dev`** *(currently at v2; required before `cmd/api` login/privacy endpoints can query `app_users`)*:
   ```powershell
   powershell -ExecutionPolicy Bypass -File backend/scripts/migrate.ps1 up
   ```
3. **Configure & start the Go API:**
   ```powershell
   Copy-Item backend\.env.example backend\.env
   Set-Location backend
   Get-Content .env | Where-Object { $_ -and $_ -notmatch '^#' } | ForEach-Object {
       $n, $v = $_ -split '=', 2; [Environment]::SetEnvironmentVariable($n.Trim(), $v.Trim(), 'Process')
   }
   go run ./cmd/api
   ```
   - **Local API Base URL:** `http://127.0.0.1:8080` (and `/api/v1`)
4. **Demonstrable Endpoints Today:**
   - `GET http://127.0.0.1:8080/health` -> `200 {"status":"ok","timestamp":"..."}`
   - `GET http://127.0.0.1:8080/api/v1/ready` -> `200 {"checks":{"database":"ok"},"status":"ready","timestamp":"..."}`
   - `POST http://127.0.0.1:8080/api/v1/auth/resend-verification` (`{"email":"demo@example.com"}`) -> `202`
   - `POST http://127.0.0.1:8080/api/v1/auth/forgot-password` (`{"email":"demo@example.com"}`) -> `202`
   - `GET http://127.0.0.1:8080/api/v1/auth/me` (unauthenticated) -> `401 UNAUTHORIZED`
   - *(Note: Authenticated login/consent/RBAC/MFA flows are demonstrated today via `go test -v -tags=integration -count=1 ./tests/integration/...`, because `cmd/api` with `local_test` has no seeded users or `/auth/register` yet.)*
5. **Database & pgAdmin Inspection:**
   - Open `http://127.0.0.1:5050` (credentials in `backend/docker-compose.yml`), connect to host `postgres`, port `5432`, DB `pmrg_dev`, user `pmrg_app`, and run:
     ```sql
     SELECT table_name FROM information_schema.tables WHERE table_schema = 'pmrg' ORDER BY table_name;
     SELECT id, occurred_at, action, resource_type, resource_id FROM pmrg.audit_logs ORDER BY id DESC LIMIT 20;
     ```

### B. Frontend Demonstration Available Today

> [!IMPORTANT]
> **Zero end-to-end frontend workflows are currently connected to the Go backend.** Additionally, `node_modules` is not installed in the workspace.

1. **Command to start frontend (requires installing dependencies first, outside backend scope):**
   ```powershell
   npm install
   npm run dev
   ```
   - **Local Frontend URL:** `http://localhost:3000`
2. **Openable Internship Pages:** `/internship`, `/register`, `/login`, `/verify-email`, `/forgot-password`, `/dashboard`, `/profile`, `/payments`, `/performance`, `/admin`, `/admin/slots`, `/admin/settings`.
3. **What genuinely works:** Static corporate pages, client-side UI navigation, and `ContactForm.tsx` submission to external Web3Forms.
4. **What is mock/visual only:** All auth (`localStorage` + Demo buttons), OTP/password reset UI, Base64 resume upload, `"Simulate Selection"`, milestone toggles, `PaymentCheckoutModal`, and `INITIAL_SAMPLE_STUDENTS` / `stipendPaidMap` in `/admin`.
5. **What requires frontend integration + backend development:** All `/api/v1` wiring (`FE-03..FE-13`, `FE-18`), plus Phases 3–6 backend APIs and hosted Supabase configuration for real Auth/Storage.

---

## 10. Missing Features and Unresolved Defects

- **Missing Backend Features:** All of Phases 3–6 (35 tables, ~35+ endpoints, outbox worker, ClamAV scan worker, payment gateway, credential PDF generator, `POST /api/v1/auth/register`).
- **Local Environment Gap:** `pmrg_dev` is at migration v2; `LocalTestProvider` has no CLI/API user seeding in `cmd/api`.
- **Unresolved Business Blockers (`BIZ-01..BIZ-14`):** All 14 stakeholder decisions in [BRD.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/BRD.md#L115-L130) remain open.
- **Unresolved Frontend/Shared Defects (`FE-01..FE-18`):** Tracked in [FRONTEND_ISSUE_REGISTER.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/FRONTEND_ISSUE_REGISTER.md#L24-L43); none are resolved in `src/`.

---

## 11. Supabase Integration Limitations

- **Verifiable on Docker PostgreSQL:** Schema `pmrg`, least-privilege roles, RLS, migrations, `user_roles`, `user_emails`, `user_sessions`, `consent_records`, `privacy_requests`, `audit_logs`, and all future Phases 3–6 business logic.
- **Simulated Locally:** Auth token issuance, password/OTP verification, and TOTP MFA (`local_test` ephemeral `ES256` provider).
- **Requires Real Supabase Auth:** Live GoTrue `ES256`/`RS256` JWKS fetch/rotation, real email verification/recovery links, and real TOTP MFA enrollment/challenge (`aal1 -> aal2`).
- **Requires Supabase Storage (Phase 3+):** Private bucket signed upload/download URLs (`resumes`, `appeal-evidence`, `credentials`).
- **Required Env Var Names (values omitted):** `AUTH_PROVIDER`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_ISSUER`, `AUTH_AUDIENCE`, `AUTH_JWKS_URL`, `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `CSRF_SECRET`, `CORS_ALLOWED_ORIGINS`, `COOKIE_SECURE`.
- **Independent Development:** Yes — Phases 3–6 backend development and Testcontainers/Docker verification can proceed independently of hosted Supabase, using `SupabaseProvider` contract tests and local storage/auth mocks until a throwaway Supabase dev project is provisioned for [SUPABASE_INTEGRATION_CHECKLIST.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/SUPABASE_INTEGRATION_CHECKLIST.md).

---

## 12. Recommended Next Development Phase

**Proceed to Phase 3: Programme, Registration, and Interview Scheduling**, with two prerequisites:
1. Apply migration `000003` to local `pmrg_dev` (`backend/scripts/migrate.ps1 up`) so local `pmrg_dev` matches the codebase.
2. Obtain stakeholder sign-off on Phase 3 blockers **`BIZ-01`** (age/minors), **`BIZ-02`** (max tracks), **`BIZ-03`** (cohort seat consumption), **`BIZ-04`** (slot rules/cutoff), and **`BIZ-09` (meeting mode)**.

---

## 13. Evidence and Source File References

- [AGENTS.md](file:///d:/sugaam/PMRG-Solution-Revamp/AGENTS.md)
- [IMPLEMENTATION_PLAN.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/IMPLEMENTATION_PLAN.md)
- [BACKEND_SCOPE.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/BACKEND_SCOPE.md)
- [BRD.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/BRD.md)
- [API_CONTRACTS.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/API_CONTRACTS.md)
- [DATABASE_SCHEMA.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/DATABASE_SCHEMA.md)
- [FRONTEND_ISSUE_REGISTER.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/FRONTEND_ISSUE_REGISTER.md)
- [SUPABASE_INTEGRATION_CHECKLIST.md](file:///d:/sugaam/PMRG-Solution-Revamp/docs/SUPABASE_INTEGRATION_CHECKLIST.md)
- [server.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/platform/httpserver/server.go)
- [handlers.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/handlers.go)
- [service.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/service.go)
- [000003_identity_and_consent.up.sql](file:///d:/sugaam/PMRG-Solution-Revamp/backend/migrations/000003_identity_and_consent.up.sql)

---

## 14. Confirmation of Unchanged Corporate Website & Frontend

No existing files in `src/`, `public/`, `backend/`, or `docs/` were modified, no dependencies were installed, no Docker volumes or `pmrg_dev` data were altered, and no commits or pushes were made. This audit report is the only new file created.
