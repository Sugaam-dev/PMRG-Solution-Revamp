# PMRG Internship Backend — Sprint A2 Completion Report

**Sprint:** A2 — Admin Registration Management  
**Date:** 2026-12-04  
**Verdict:** **SPRINT A2 COMPLETE WITH EXPLICIT LIMITATIONS** *(Hosted Supabase Auth/Storage/ClamAV verification, `BIZ-*` unresolved policy portions, and unapproved registration review mutations/CSV export remain external/pending items.)*

---

## 1. Executive Summary

Sprint A2 extended the Go modular monolith (`backend/`) to deliver **Administrative Registration Management** using the existing Sprint A1 `pmrg` schema (migration v4, 15 application tables, zero new tables/migrations required). Authorized `admin` and `hr` staff (with verified `aal2` MFA) can now list, search, filter, sort, paginate, and inspect both **pre-application registered candidates** and **draft/submitted applications**, view **authoritative registration dashboard statistics**, and inspect **document metadata and clean signed downloads** while preserving strict RBAC, MFA, CSRF, and zero-seat-consumption invariants.

---

## 2. Requirement-to-Implementation Traceability

| Requirement (Sprint A2) | Implementation |
| :--- | :--- |
| Admin candidate listing, search, filters, sorting, pagination | `backend/db/queries/admission.sql` (`ListAdminRegisteredStudentsFiltered`, `CountAdminRegisteredStudentsFiltered`, `ListEnrollmentTracksByEnrollmentIDs`), `backend/internal/modules/admission/{admin.go,handlers.go}` (`GET /api/v1/admin/students`) |
| Pre-application candidate visibility & detail | `GetAdminCandidateByUserID`, `GET /api/v1/admin/candidates/{userId}`, fallback in `GET /api/v1/admin/students/{enrollmentId}` |
| Admin registration dashboard summary & breakdowns | `GetAdminRegistrationSummaryStats`, `GetAdminRegistrationCountsByProgramme`, `GetAdminRegistrationCountsByCohort`, `GetAdminApplicationCountsByTrack` (`GET /api/v1/admin/students/stats`) |
| Document metadata & clean download access | `backend/internal/modules/documents/{service.go,handlers.go}` (`GET /api/v1/files/{fileId}/metadata`, `GET /api/v1/files/{fileId}/download-url`) |
| Registration review & CSV export | Read-only completeness assessment implemented (`computeCompleteness`); review mutation workflows, notes, corrections, and CSV export documented as unapproved/pending (`BIZ-*`) |
| Handover & Contracts | `docs/API_CONTRACTS.md`, `docs/INTEGRATION_HANDOVER.md`, `docs/SPRINT_A2_COMPLETION_REPORT.md` |

---

## 3. Existing APIs Reused

- `POST /api/v1/auth/login`, `/mfa/enroll`, `/mfa/verify`, `/register`, `/verify-email`
- `GET /api/v1/files/{fileId}/download-url` (reused `admin|hr` + `aal2` + `uploaded && clean` gate)
- `GET /api/v1/student/profile`, `GET /api/v1/student/registration`, `GET /api/v1/student/applications`, `GET /api/v1/student/applications/{applicationId}`
- `GET/POST/PATCH /api/v1/admin/programmes*`, `/admin/cohorts*`, `/admin/tracks*` (`admin` + `aal2` only)

---

## 4. New or Extended API Contracts

- **Extended:** `GET /api/v1/admin/students` — Search (`search`), filters (`programme`/`programme_id`, `cohort`/`cohort_id`, `track`/`track_id`, `application_status`, `stage`/`onboarding_stage`, `document_status`, `registered_from`, `registered_to`), allowlisted sorting (`sort_by`, `sort_order`), bounded pagination (`page >= 1`, `page_size 1..100`), batch track loading (zero N+1), includes pre-application registered candidates (`enrollment_id: null`).
- **Extended:** `GET /api/v1/admin/students/{enrollmentId}` — Returns `registration` (backward-compatible), `candidate`, `profile`, `enrollment`, `tracks`, `documents`, `resume`, `completeness`, `review` (`mode: "read_only"`), `next_stages_available`; falls back to `user_id` lookup if no enrollment matches.
- **New:** `GET /api/v1/admin/candidates/{userId}` — Explicit candidate-identity detail endpoint supporting candidates with 0 or more enrollments without fabricating enrollment rows.
- **New:** `GET /api/v1/admin/students/stats` — Authoritative registration dashboard summary and programme/cohort/track breakdowns with optional date/programme/cohort filters and explicit `future_stages` (`available: false`).
- **New:** `GET /api/v1/files/{fileId}/metadata` — Authorized (`owner` OR `admin|hr` + `aal2`) file metadata without storage `bucket`, `object_key`, or signed URLs.

---

## 5. Administrative Permission Matrix

| Operation | `student` | `mentor` | `hr` (`aal1`) | `hr` (`aal2`) | `admin` (`aal1`) | `admin` (`aal2`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| List registered candidates (`GET /admin/students`) | `403` | `403` | `403` | **Allowed** | `403` | **Allowed** |
| Retrieve candidate/enrollment detail | `403` | `403` | `403` | **Allowed** | `403` | **Allowed** |
| View dashboard statistics (`GET /admin/students/stats`) | `403` | `403` | `403` | **Allowed** | `403` | **Allowed** |
| View document metadata (`GET /files/{id}/metadata`) | Owner only | `403` | `403` | **Allowed** | `403` | **Allowed** |
| Download clean document (`GET /files/{id}/download-url`) | Owner only | `403` | `403` | **Allowed** | `403` | **Allowed** |
| Modify programme/cohort/track config | `403` | `403` | `403` | `403` | `403` | **Allowed** |
| Modify user roles / account status | `403` | `403` | `403` | `403` | `403` | **Allowed** |
| Export candidate records (CSV) | — | — | — | Pending Approval | — | Pending Approval |
| Registration review mutations / notes | — | — | — | Pending Approval | — | Pending Approval |

---

## 6. Candidate Listing & Filtering Behavior

- Queries `pmrg.app_users` joined to active `student` `user_roles`, left-joining `user_emails`, `student_profiles`, `stored_files`, `enrollments`, `cohorts`, and `programmes`.
- Multi-track filtering uses `EXISTS (...)` on `pmrg.enrollment_tracks` so selecting multiple tracks **never** duplicates listing rows or inflates `total`.
- `LIKE` wildcards (`\`, `%`, `_`) in `search` are escaped via `escapeLikePattern`; malformed raw query strings (e.g. semicolons) and invalid filter/sort/pagination parameters are rejected with `400 VALIDATION_ERROR`.
- Tracks are batch-loaded via `ListEnrollmentTracksByEnrollmentIDs` (`ANY($1::uuid[])`) to prevent N+1 queries.

---

## 7. Candidate Identity vs. Enrollment Handling

- Registered candidates without a `student_profiles` or `enrollments` row appear in `GET /api/v1/admin/students` with `enrollment_id: null`, `has_application: false`, `application_status: null`, and `document_status: "missing"`.
- No fake `enrollments` rows are ever created.
- Detail lookup supports both `enrollmentId` (`/admin/students/{enrollmentId}`) and `userId` (`/admin/candidates/{userId}` or fallback).

---

## 8. Candidate Detail Behavior

- Returns `candidate`, `profile`, `enrollment` (or `applications[]` when queried by `userId`), `tracks`, `documents[]`, `resume`, `completeness`, `review`, and `next_stages_available`.
- Excludes passwords, `auth_subject`, tokens, MFA secrets, storage `bucket`/`object_key`, and signed download URLs.
- Records `ADMIN_REGISTRATION_VIEWED` in `pmrg.audit_logs`.

---

## 9. Dashboard Metric Definitions

- `total_registered_candidates`: `COUNT(DISTINCT user_id)` of non-deleted `app_users` with active `student` role.
- `verified_identity_candidates`: `COUNT(DISTINCT user_id)` with `status = 'active'` and verified personal email.
- `candidates_without_profile` / `candidates_without_application`: `COUNT(DISTINCT user_id)` missing profile or enrollment.
- `candidates_with_draft_application` / `candidates_with_submitted_application`: `COUNT(DISTINCT user_id)` with at least one draft/submitted enrollment.
- `applications_total`, `applications_draft`, `applications_submitted`: `COUNT(DISTINCT enrollment_id)` by status.
- `applications_with_incomplete_documents` / `pending_document_scans` / `quarantined_documents` / `clean_documents`: `COUNT(DISTINCT enrollment_id)` by resume upload & scan state.
- `by_track`: `COUNT(DISTINCT enrollment_id)` per track; **sum across tracks may exceed unique candidate/application counts** when multi-track selection is enabled.
- `future_stages`: Explicitly reports `interview_scheduling`, `selection`, `payments`, and `onboarding` as `available: false` (never fabricated as zero activity).

---

## 10. Document Access Security

- `GET /api/v1/files/{fileId}/metadata` and `GET /api/v1/files/{fileId}/download-url` enforce `owner OR ((admin || hr) && aal2)`.
- Pending scans return `409 FILE_NOT_SCANNED_CLEAN`; infected files return `403 FILE_INFECTED`; incomplete uploads return `409 FILE_NOT_UPLOADED`.
- Signed download URLs expire in 60s and are not logged; `FILE_METADATA_VIEWED` and `FILE_DOWNLOAD_SIGNED` audit events are recorded.
- `LocalTestScanner` remains explicitly identified as local-only simulation; production ClamAV integration remains required.

---

## 11. Approved Review & Export Functionality

- **Registration Review:** Read-only `completeness` checklist (`email_verified`, `profile_completed`, `age_18_plus`, `resume_uploaded`, `resume_scan_clean`, `application_created`, `application_submitted`, `missing_requirements[]`) is provided. Registration review outcome mutations, admin notes, and correction workflows are **not approved** in `BRD.md`/`API_CONTRACTS.md` and remain unimplemented pending stakeholder approval.
- **CSV Export:** Not approved in `BRD.md`/`API_CONTRACTS.md`; documented as a pending requirement rather than implemented speculatively.

---

## 12. Database & Migration Changes

- **None.** Existing Sprint A1 migration `000004` (`pmrg_dev` at `version = 4, dirty = f`, 15 application tables + `schema_migrations`) and existing indexes satisfy all Sprint A2 requirements. `sqlc generate` updated `internal/platform/database/db/admission.sql.go` from `db/queries/admission.sql`.

---

## 13. Candidate / Admin Data Consistency Evidence

- Both `/api/v1/student/registration` and `/api/v1/admin/students*` query the same `pmrg.app_users`, `pmrg.student_profiles`, `pmrg.enrollments`, `pmrg.enrollment_tracks`, and `pmrg.stored_files` tables.
- Verified in live `pmrg_dev` run: candidate `GET /api/v1/student/registration` returned the exact same `application.id` and `submitted` state as `GET /api/v1/admin/students/{enrollmentId}`.

---

## 14. Exact Unit & Integration Test Results

Executed after the final code edit:
- `gofmt -l .`: Clean (0 diffs)
- `go mod verify`: `all modules verified`
- `go vet ./...`: Pass (exit 0)
- `go build ./...`: Pass (exit 0)
- `go test -v -count=1 ./...`: **29/29** top-level unit tests passed (`admission`: 4, `documents`: 3, `identity`: 4, `identity/auth`: 2, `platform/config`: 8, `platform/httpserver`: 8).
- `go test -v -tags=integration -count=1 ./tests/integration/...`: **5/5** PostgreSQL Testcontainers integration tests passed (`TestFoundation_MigrationsRolesRLSAndAudit`, `TestIdentity_DualEmailRBACMFACSRFRevocationAndConsent`, `TestIdentity_CrossSystemConsistencyAndConsentDBRestrictions`, `TestSprintA1_EndToEndAdmissionWorkflowAndInvariants`, `TestSprintA2_AdminRegistrationManagementAndSecurity`).
- `go test -race`: Unsupported in current Windows environment without CGO (`go: -race requires cgo; enable cgo by setting CGO_ENABLED=1`).
- `git diff --check`: Clean (exit 0).

---

## 15. Live Local API Verification Results

Executed against `cmd/api` on `127.0.0.1:18082` connected to local `pmrg_dev` (`127.0.0.1:5433`):
- Admin login + `aal2` MFA: `200` / `200`
- HR user registration, role grant, login, `aal2` MFA: `200`
- `GET /api/v1/admin/students?page=1&page_size=2`: `200` (`total=15`, `len=2`)
- Search (`?search=`), Programme (`?programme=`), Cohort (`?cohort=`), Track (`?track=`), Status (`?application_status=submitted`): all `200` with exact expected counts
- `GET /api/v1/admin/students/{enrollmentId}`: `200` (`application_status=submitted`)
- `GET /api/v1/admin/students/{userId}` (pre-application candidate): `200` (`enrollment=null`)
- `GET /api/v1/files/{fileId}/metadata`: `200`; `GET /api/v1/files/{fileId}/download-url` (clean): `200`; infected file download-url: `403`
- `GET /api/v1/admin/students/stats`: `200` (`total_candidates=15`, `submitted=5`, `quarantined=2`)
- `GET /api/v1/student/registration` consistency: `200` (`appIDMatch=True`)
- Student on `/admin/students`: `403`; HR `aal2` on `/admin/students`: `200`; HR `aal2` on `POST /admin/programmes`: `403`

---

## 16. PostgreSQL Verification Evidence

Verified on `pmrg_dev` (`pmrg_app` role):
- `pmrg.schema_migrations`: `version = 4, dirty = f`
- Seat invariants: `SUM(reserved_seats) = 0`, `SUM(confirmed_seats) = 0`
- Stats reconciliation: SQL counts (`total_candidates`, `submitted`, `quarantined`) matched `/api/v1/admin/students/stats` exactly.
- Audit trail: `ADMIN_REGISTRATION_VIEWED`, `FILE_METADATA_VIEWED`, `FILE_DOWNLOAD_SIGNED` persisted in `pmrg.audit_logs`.

---

## 17. Security & Secret-Scanning Results

- `govulncheck ./...`: `No vulnerabilities found.` (exit 0)
- `gitleaks` (`zricethezav/gitleaks:latest`):
  - `backend/`: **0 leaks found** (`exit 0`, ~570.48 KB scanned)
  - `docs/`: **0 leaks found** (`exit 0`, ~325.53 KB scanned)
- Dev seeding (`LOCAL_DEV_SEED_USERS`) remains default-disabled and restricted to `local`/`test` + `local_test` + `pmrg_dev`/`pmrg_test`/`pmrg_race_init` + `pmrg_app`.

---

## 18. Existing Frontend Secret Finding Status

- **File:** `src/app/contact/ContactForm.tsx` (Line 16)
- **RuleID:** `generic-api-key` (`WEB3FORMS_ACCESS_KEY`; value not printed)
- **Classification:** Pre-existing publicly committed Web3Forms client key (`FE-12` / `SEC-05`).
- **Recommended Remediation:** Frontend team should remove the hardcoded key when migrating `/contact` to `POST /api/v1/public/contact` and rotate the key if needed.
- **Owner:** Frontend / Security team (`src/` untouched in backend scope).

---

## 19. Remaining Business Decisions

All `BIZ-01..BIZ-14` unresolved portions, `FE-01..FE-18`, and `ARCH-01..ARCH-06` are preserved untouched. Additionally, administrative registration review outcome/note/correction workflows and candidate CSV export remain pending stakeholder approval.

---

## 20. Frontend Handover Matrix

Updated in [INTEGRATION_HANDOVER.md](INTEGRATION_HANDOVER.md) Section 6 & Section 7 for `/admin`, `/dashboard`, and `/profile`.

---

## 21. Hosted Supabase Limitations

Hosted Supabase Auth (`ES256`/`RS256` JWKS, real email OTP), TOTP MFA, Private Storage signed URLs, and ClamAV (`clamd`) remain pending hosted credentials ([SUPABASE_INTEGRATION_CHECKLIST.md](SUPABASE_INTEGRATION_CHECKLIST.md)).

---

## 22. Changed File Inventory

- **Backend:** `backend/db/queries/admission.sql`, `backend/internal/platform/database/db/admission.sql.go`, `backend/internal/modules/admission/{admin.go,admin_test.go,handlers.go,service.go}`, `backend/internal/modules/documents/{handlers.go,service.go}`, `backend/tests/integration/sprint_a2_test.go`
- **Docs:** `docs/API_CONTRACTS.md`, `docs/INTEGRATION_HANDOVER.md`, `docs/SPRINT_A2_COMPLETION_REPORT.md`

---

## 23. Confirmation of Unchanged Corporate Website & Frontend

`git status --short src/ public/ package.json` returned zero changes. No git commits or pushes were made.

---

## 24. Local Startup & Demonstration Commands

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

## 25. Sprint A3 Prerequisites

Sprint A2 administrative registration listing, detail, dashboard summary, and document access APIs are verified locally and ready for **Sprint A3 (Interview and Selection Management)**, subject to `BIZ-04` and `BIZ-09` (meeting link validation/expiry) sign-off.
