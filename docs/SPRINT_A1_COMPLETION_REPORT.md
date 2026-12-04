# PMRG Internship Backend — Sprint A1 Completion Report

**Sprint:** A1 — Programme, Candidate Registration and Application Management  
**Date:** 2026-12-04  
**Verdict:** **SPRINT A1 COMPLETE WITH EXPLICIT LIMITATIONS** *(Hosted Supabase Auth/Storage verification and unresolved `BIZ-*` policy portions remain external blockers.)*

---

## 1. Executive Summary

Sprint A1 implemented the **Programme, Track & Cohort Management**, **Candidate Registration (`POST /api/v1/auth/register`)**, **Private Document Handling**, **Candidate Profile Management**, **Internship Application Management**, **Candidate Portal Read APIs**, and **Basic Admin Registration Read APIs** inside the Go modular monolith (`backend/`), alongside hardened development-only user seeding (`LOCAL_DEV_SEED_USERS`) and migration `000004_sprint_a1_admission_core`.

All automated unit tests, Testcontainers PostgreSQL integration tests, `govulncheck`, `gitleaks` (on `backend/` and `docs/`), and 21-step live E2E API + PostgreSQL persistence checks passed against local Docker PostgreSQL (`pmrg_dev` at migration v4).

---

## 2. Approved Business Decisions

Recorded in [BRD.md](BRD.md) Section 6 and [DECISION_LOG.md](DECISION_LOG.md):
- **`BIZ-01` (Partially Resolved):** Only candidates aged **18 years or older** (exact calendar date calculation) are eligible; no parental/guardian consent workflow.
- **`BIZ-02` (Partially Resolved):** `max_tracks_selectable` is administrator-configurable and persisted on `pmrg.programmes` (`NULL` or `<= 0` blocks track selection/submission; no hardcoded production default).
- **`BIZ-03` (Partially Resolved):** Registration, application creation, application submission, and interview scheduling do **not** consume cohort seats; selection reserves a seat and verified payment confirms it.
- **Preserved Sprint A0 Decisions:** Cashfree gateway, payment strictly after selection, undecided fee structure/amount, dual-mode interview scheduling with manual online meeting links, shared authoritative backend records, deferred post-admission onboarding/lifecycle, unchanged frontend/corporate site.

---

## 3. Remaining Unresolved Decisions

- **`BIZ-01` (Open portion):** Exact reference-date timezone policy (UTC calendar date used locally).
- **`BIZ-02` (Open portion):** Scope of track limit (per programme vs per application vs per candidate across cohorts) and multi-track fee/mentor impact.
- **`BIZ-03` (Open portion):** Seat reservation duration/expiry, cancellation, release, reallocation, and waitlist policies.
- **`BIZ-04..BIZ-14`**, **`FE-01..FE-18`**, and **`ARCH-01..ARCH-06`**: Preserved untouched.

---

## 4. Requirement-to-Implementation Traceability

| Requirement | Implementation |
| :--- | :--- |
| Programme, Track & Cohort Config (`BIZ-02`, `BIZ-03`) | `backend/migrations/000004_sprint_a1_admission_core.up.sql`, `backend/internal/modules/programme/{service,handlers}.go` |
| Candidate Registration & 18+ Age Check (`BIZ-01`) | `backend/internal/modules/identity/register.go` (`POST /api/v1/auth/register`) |
| Private Document Upload & Scan Gate | `backend/internal/modules/documents/{storage,service,handlers}.go` (`LocalStorageProvider`, `SupabaseStorageProvider`, `LocalTestScanner`) |
| Profile, Application Draft/Submit & Read APIs | `backend/internal/modules/admission/{service,handlers}.go` |
| Dev Seeding Hardening | `backend/internal/platform/config/config.go` (`ValidateLocalDevSeedDatabaseURL`), `backend/internal/modules/identity/dev_seed.go` |

---

## 5. Implemented Backend Modules

- `internal/modules/identity` (extended with `register.go`, `WriteAudit`, hardened `dev_seed.go`)
- `internal/modules/programme` (public programme retrieval + `admin` `aal2` CRUD for programmes, cohorts, tracks)
- `internal/modules/documents` (`StorageProvider`, `LocalStorageProvider`, `SupabaseStorageProvider`, `LocalTestScanner`, magic-byte/SHA-256/path-traversal/quarantine enforcement)
- `internal/modules/admission` (candidate profile CRUD, draft/submit application lifecycle, `student/registration`, `admin/students` read APIs)

---

## 6. Database Migrations & Schema Changes

- **Migration `000004_sprint_a1_admission_core`:** Added 8 tables (`programmes`, `cohorts`, `tracks`, `programme_faqs`, `stored_files`, `student_profiles`, `enrollments`, `enrollment_tracks`) with `REVOKE ALL` from `PUBLIC`/`anon`/`authenticated`, `pmrg_app` grants, and RLS enabled with `pmrg_app`-only policies (`ARCH-01`).
- **Verified Both:** Upgrade `v3 -> v4` and fresh `v1 -> v4` in Testcontainers; upgraded local `pmrg_dev` from `v3` (`dirty=f`) to `v4` (`dirty=f`). Total tables in `pmrg`: 15 application tables + `schema_migrations`.

---

## 7. Complete Implemented API Inventory (Sprint A1 Additions)

- **Public:** `GET /api/v1/public/programme`, `POST /api/v1/auth/register`
- **Documents (Authed + CSRF):** `POST /api/v1/files/upload-init`, `PUT /api/v1/files/local-upload/{fileId}` (local only), `POST /api/v1/files/{fileId}/complete`, `GET /api/v1/files/{fileId}/download-url`, `GET /api/v1/files/local-download/{fileId}` (local only)
- **Candidate (`student` + Authed + CSRF):** `GET/PUT/PATCH /api/v1/student/profile`, `GET /api/v1/student/registration`, `GET/POST /api/v1/student/applications`, `GET/PATCH /api/v1/student/applications/{applicationId}`, `POST /api/v1/student/applications/{applicationId}/submit`
- **Admin (`admin`/`hr` + `aal2` + CSRF):** `GET/POST /api/v1/admin/programmes`, `PATCH /api/v1/admin/programmes/{programmeId}`, `GET/POST /api/v1/admin/cohorts`, `GET/PATCH /api/v1/admin/cohorts/{cohortId}`, `GET/POST /api/v1/admin/tracks`, `PATCH /api/v1/admin/tracks/{trackId}`, `GET /api/v1/admin/students`, `GET /api/v1/admin/students/{enrollmentId}`

---

## 8. Candidate Registration Workflow

```mermaid
sequenceDiagram
    participant C as Candidate
    participant API as Go API (/api/v1)
    participant Auth as Auth Provider (local_test / Supabase)
    participant DB as PostgreSQL (pmrg.*)

    C->>API: POST /auth/register (DOB, email, password, consents)
    API->>API: Validate 18+ calendar age & payload
    API->>Auth: CreateUser (EmailConfirm=false)
    API->>DB: TX insert app_users, user_roles(student), user_emails, consent_records
    API-->>C: 201 Created (verification_required=true)
    C->>API: POST /auth/verify-email (OTP)
    API->>Auth: VerifyEmail
    API->>DB: Activate app_users & user_emails
    C->>API: PUT /student/profile & POST /files/upload-init -> PUT -> /complete
    C->>API: POST /student/applications (cohort_id, track_ids[])
    C->>API: POST /student/applications/{id}/submit
    API->>DB: SELECT FOR UPDATE + verify 18+, profile, track limit, clean resume -> submitted
    API-->>C: 200 OK (application_status=submitted, 0 seats consumed)
```

---

## 9. Authentication-Provider Consistency Strategy

- Pre-check `ResolveLoginEmail` in PostgreSQL before `provider.CreateUser`.
- On PostgreSQL transaction failure, `ProvisionIdentity` compensates by calling `provider.DeleteUser` strictly for the newly created `provUser.AuthSubject`.
- `pgconn.PgError` `23505` unique violations map cleanly to `409 EMAIL_ALREADY_EXISTS`; concurrent duplicate registrations result in 1 `201` and `N-1` `409` responses.

---

## 10. Programme & Track Configuration Behavior

- `pmrg.programmes.max_tracks_selectable` is nullable with `CHECK (max_tracks_selectable IS NULL OR max_tracks_selectable > 0)`.
- When `NULL`, application creation and submission fail closed with `422 PROGRAMME_CONFIG_INCOMPLETE`.
- Duplicate track IDs (`400 DUPLICATE_TRACKS`), tracks from another programme (`400 INVALID_TRACK`), and selections exceeding `max_tracks_selectable` (`422 TRACK_LIMIT_EXCEEDED`) are rejected.

---

## 11. Cohort Capacity Behavior

- `pmrg.cohorts` tracks `max_seats`, `reserved_seats` (`0`), and `confirmed_seats` (`0`) with `CHECK (reserved_seats + confirmed_seats <= max_seats)`.
- Verified in both Testcontainers and live `pmrg_dev` that registration, application creation, and application submission leave `reserved_seats = 0` and `confirmed_seats = 0`.

---

## 12. Candidate Profile & Application Workflow

- Profile derived strictly from `actor.UserID`; unknown/protected fields rejected via `DisallowUnknownFields()`.
- Application submission acquires `FOR UPDATE` lock on `enrollments`, verifies 18+ DOB, profile completeness, `max_tracks_selectable`, and `uploaded + clean` resume, and transitions `draft -> submitted` atomically.

---

## 13. Document Security & Storage Limitations

- `LocalStorageProvider` enforces UUID object keys, `filepath.Clean` prefix containment (blocking `../` traversal), HMAC-SHA256 signed upload/download URLs, magic-byte verification, size limits (`5MB` resume / `10MB` appeal), and `LocalTestScanner` EICAR quarantine (`403 FILE_INFECTED`).
- Unscanned (`pending`) or infected files cannot be downloaded or used for application submission.
- **Limitation:** Real Supabase Private Storage signed URLs and ClamAV daemon (`clamd`) scanning are deferred until hosted Supabase credentials / ClamAV integration.

---

## 14. Candidate Portal & 15. Admin Registration API Availability

- **Candidate:** `GET /api/v1/student/registration`, `GET/PUT/PATCH /api/v1/student/profile`, `GET/POST/PATCH /api/v1/student/applications*` return authoritative PostgreSQL records with `next_stages_available: false` for deferred stages.
- **Admin:** `GET /api/v1/admin/students` (bounded pagination `1..100`) and `GET /api/v1/admin/students/{enrollmentId}` enforce `admin|hr` + `aal2` MFA and read from the same authoritative tables.

---

## 16. Exact Automated Test Results

*(Final run executed after last edit to `service.go` — see task logs)*:
- `gofmt -l .`: Clean (0 diffs)
- `go mod verify`: `all modules verified`
- `go vet ./...`: Pass
- `go build ./...`: Pass
- `go test -count=1 ./...`: All packages pass (`documents`, `identity`, `identity/auth`, `platform/config`, `platform/httpserver`)
- `go test -v -tags=integration -count=1 ./tests/integration/...`: **4/4** integration tests passed (`TestFoundation_MigrationsRolesRLSAndAudit`, `TestIdentity_DualEmailRBACMFACSRFRevocationAndConsent`, `TestIdentity_CrossSystemConsistencyAndConsentDBRestrictions`, `TestSprintA1_EndToEndAdmissionWorkflowAndInvariants`)
- `govulncheck ./...`: `No vulnerabilities found.`

---

## 17. Live API Verification & 18. PostgreSQL Persistence Evidence

- **21/21** live E2E checks passed against `cmd/api` on `127.0.0.1:18080` + `pmrg_dev`: Admin login + `aal2` MFA, programme/track/cohort creation, public programme GET, candidate register/verify-email/login, profile upsert, application create, file upload-init/PUT/complete (`clean`), resume attach, application submit, candidate registration GET, admin students list & detail GET.
- **PostgreSQL `pmrg_dev`:** `version = 4, dirty = f`; `reserved_seats = 0, confirmed_seats = 0`; `enrollments` (`submitted`, `registered_unverified`); `stored_files` (`uploaded`, `clean`); all 9 Sprint A1 audit actions persisted in `pmrg.audit_logs`.

---

## 19. Security Verification & Secret-Scanning Results

- **Hardened Dev Seeding:** `ValidateLocalDevSeedDatabaseURL` + runtime `SELECT current_database(), current_user` verify `pmrg_dev`/`pmrg_test`/`pmrg_race_init` and `pmrg_app` role (residual limitation: local port-forwarding/SSH tunnels cannot be disproved by SQL/DSN alone).
- **Secret Scanning (`zricethezav/gitleaks:latest` via Docker):**
  - `/repo/backend` (468.83 KB): **0 leaks found** (`exit 0`).
  - `/repo/docs` (310.89 KB): **0 leaks found** (`exit 0`).
  - Full-repo scan reported 1 pre-existing finding in untouched `src/` (consistent with `FE-12` client key in `ContactForm.tsx`; not printed).

---

## 20. Local Startup & Demonstration Instructions

```powershell
docker compose -f backend/docker-compose.yml up -d
powershell -ExecutionPolicy Bypass -File backend/scripts/migrate.ps1 up
Set-Location backend
$env:APP_ENV = 'local'
$env:DATABASE_URL = 'postgres://pmrg_app:pmrg_local_app_pw@127.0.0.1:5433/pmrg_dev?sslmode=disable'
$env:AUTH_PROVIDER = 'local_test'
$env:LOCAL_DEV_SEED_USERS = 'true'
$env:STORAGE_PROVIDER = 'local'
$env:FILE_SCANNER = 'local_test'
go run ./cmd/api
```

---

## 21. Frontend Handover Matrix

Updated in [INTEGRATION_HANDOVER.md](INTEGRATION_HANDOVER.md) Section 6 for `/internship`, `/register`, `/login`, `/dashboard`, `/profile`, `/admin`, `/admin/settings`.

---

## 22. Hosted Supabase Verification Backlog

Hosted Supabase Auth (`ES256`/`RS256` JWKS, real email OTP), TOTP MFA, and Private Storage signed URLs remain pending credentials ([SUPABASE_INTEGRATION_CHECKLIST.md](SUPABASE_INTEGRATION_CHECKLIST.md)).

---

## 23. Changed File Inventory

- Docs: `BRD.md`, `DECISION_LOG.md`, `STATE_MACHINES.md`, `INTEGRATION_HANDOVER.md`, `SPRINT_A1_COMPLETION_REPORT.md`
- Migrations & `sqlc`: `000004_sprint_a1_admission_core.{up,down}.sql`, `db/queries/{programme,documents,admission}.sql`, `internal/platform/database/db/*.go`
- Backend: `cmd/api/main.go`, `.env.example`, `internal/platform/config/{config,config_test}.go`, `internal/modules/identity/{service,handlers,register,register_test,dev_seed,dev_seed_test}.go`, `internal/modules/programme/{service,handlers}.go`, `internal/modules/documents/{storage,storage_test,service,handlers}.go`, `internal/modules/admission/{service,handlers}.go`, `tests/integration/sprint_a1_test.go`

---

## 24. Confirmation of Unchanged Corporate Website & Frontend

`git status` confirms zero changes to `src/`, `public/`, `package.json`, or any corporate website/frontend files. No commits or pushes were made.

---

## 25. Sprint A2 Prerequisites

Sprint A1 endpoints and schema are ready for Sprint A2 (Admin Registration Management: search, filters, registration statistics, and application review), with no additional Sprint A2 business blockers beyond existing `BIZ-01..BIZ-03` open scope questions.
