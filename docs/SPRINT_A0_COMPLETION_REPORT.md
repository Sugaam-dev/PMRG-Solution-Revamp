# PMRG Internship Backend — Sprint A0 Completion Report

**Sprint:** A0 — Admission Roadmap Alignment and Local Environment Readiness  
**Date:** 2026-12-04  
**Verdict:** **SPRINT A0 COMPLETE WITH EXPLICIT LIMITATIONS** *(Hosted Supabase credentials and unresolved stakeholder business decisions `BIZ-01..BIZ-14` remain external blockers for Sprint A1–A4 production rules.)*

---

## 1. Executive Summary

Sprint A0 aligned the PMRG Go backend roadmap and architecture documentation to the prioritized **Internship Admission and Payment Management** milestone (`Sprint A0–A5`), resolved the local environment gaps identified in [CURRENT_INTERNSHIP_IMPLEMENTATION_AUDIT.md](CURRENT_INTERNSHIP_IMPLEMENTATION_AUDIT.md), and verified authenticated backend workflows locally against Docker PostgreSQL (`pmrg_dev`) using `LocalTestProvider`.

No admission business endpoints (programme registration, interview scheduling, Cashfree payments, or onboarding) were implemented in Sprint A0, and zero files in `src/` or `public/` were modified.

---

## 2. Confirmed Business Decisions

Recorded in [BRD.md](BRD.md) Section 7.1 and [DECISION_LOG.md](DECISION_LOG.md) (`ADR-011`):

1. **Cashfree** is the selected payment gateway (partially resolves `BIZ-09`).
2. Payment occurs **after interview and successful selection**.
3. Candidates must **not** be required to pay before registration or interview.
4. Fee structure is **undecided** (`BIZ-05`); payment must not be assumed to be a registration fee, programme fee, or installment category until approved.
5. Fee amount is **undecided** (`BIZ-05`); no production fee amounts were invented or hardcoded.
6. Interview scheduling supports **both** candidate booking of available slots and admin assignment of interview slots (`BIZ-04` partially resolved).
7. Interviews are **online with a manually supplied meeting link** (`BIZ-09` partially resolved).
8. Admin portal must expose authorized registration details, payment details, and interview schedules.
9. Candidate portal must expose the candidate's own registration details, payment details, and interview schedule.
10. Candidate and admin views must use the **same authoritative backend records** in `pmrg.*`.
11. Internship onboarding and subsequent lifecycle features are **deferred** until the admission milestone (`Sprint A0–A5`) is accepted.
12. The corporate website and existing Next.js frontend (`src/`) remain **unchanged**.

---

## 3. Remaining Unresolved Decisions

All `BIZ-01..BIZ-14`, `FE-01..FE-18`, and `ARCH-01..ARCH-06` identifiers are preserved:

- **`BIZ-01`** (Open): Minimum participant age and under-18 parental consent (`Sprint A1`).
- **`BIZ-02`** (Open): Maximum tracks selectable per enrollment (`Sprint A1`).
- **`BIZ-03`** (Open): Exact cohort `max_seats` consumption event and waitlist rules (`Sprint A1`).
- **`BIZ-04`** (Partially Resolved): Candidate booking + admin assignment approved; slot duration, booking cutoff, capacity, cancellation, and rescheduling rules remain open (`Sprint A3`).
- **`BIZ-05`** (Open — Conflict Escalated): Fee structure, fee amount, GST inclusive vs `+18%`, GSTIN/SAC remain undecided (`Sprint A4`).
- **`BIZ-06`** (Open): Coupon applicability and refund eligibility matrix (`Sprint A4`).
- **`BIZ-07`** (Open): Installment 2 due trigger/overdue rules if installment model is approved (`Sprint A4`).
- **`BIZ-09`** (Partially Resolved): Cashfree + manual online meeting links approved; Cashfree merchant/webhook credentials and meeting link validation/expiry rules remain open (`Sprint A3`/`A4`).
- **`BIZ-08`, `BIZ-10`, `BIZ-11`, `BIZ-12`, `BIZ-13`, `BIZ-14`** (Open): Attendance formula, Improvement reassessment, stipend tax/KYC, completion/appeals, DPDP Grievance Officer/retention, and `@pmrgsolution.com` provisioning mode (`Sprint A5` / Deferred Post-Admission).

---

## 4. Original-Phase-to-Admission-Sprint Traceability

Full traceability matrix added in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) Section 4.1:

| Admission Sprint | Original Phase(s) | Scope Summary |
| :--- | :--- | :--- |
| **Sprint A0** | Phase 1, Phase 2 (Readiness) | Roadmap alignment, local migration `000003`, dev-only `local_test` seeding, local auth verification |
| **Sprint A1** | Phase 2 (`/register`), Phase 3 (Programme/Docs), Phase 4 (Profile) | Cohorts/tracks/FAQs, `POST /auth/register`, profile/application persistence, document upload/scan, candidate read APIs |
| **Sprint A2** | Phase 4 (Admin Student Read/Review) | Authorized candidate listing, search/filter/pagination, registration stats, dossier review, audit events |
| **Sprint A3** | Phase 3 (Scheduling), Phase 4 (Selection) | Slot CRUD, candidate booking + admin slot assignment, capacity protection, manual meeting links, evaluation/selection |
| **Sprint A4** | Phase 5 (Finance & Payments) | Post-selection payment eligibility, approved fee config, Cashfree adapter + local mock, webhooks, reconciliation, receipts |
| **Sprint A5** | Phase 7 & Phase 8 (Admission Gate) | Candidate & admin dashboards, E2E admission verification, security/DB consistency tests, handover, hosted checklists |
| **Deferred** | Phase 4 (Company Email/Unlock), Phase 6 | `@pmrgsolution.com` provisioning, attendance, work logs, Month-3 evaluations, stipends, credentials |

---

## 5. Revised Admission Lifecycle

```text
Registration → Application → Interview Scheduling → Interview Evaluation → Selection → Payment Eligibility → Verified Payment → Admission Completion
```

Pre-selection payment initiation is blocked; post-admission onboarding and internship lifecycle workflows are deferred until Sprint A5 acceptance.

---

## 6. Local Migration Results

- **Target Verified:** Docker container `pmrg-postgres` (`postgres:16-alpine`), host `127.0.0.1`, port `5433`, database `pmrg_dev`.
- **Pre-Migration State:** `version = 2`, `dirty = f`, `audit_logs` = 0 rows. Non-destructive `pg_dump` backup taken prior to migration.
- **Execution:** `powershell -ExecutionPolicy Bypass -File backend/scripts/migrate.ps1 up` -> `3/u identity_and_consent (274.238517ms)`.
- **Post-Migration State:** `version = 3`, `dirty = f`.

---

## 7. Development-Only Seeding Implementation

- **Files:** [config.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/platform/config/config.go), [dev_seed.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/dev_seed.go), [main.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/cmd/api/main.go), [.env.example](file:///d:/sugaam/PMRG-Solution-Revamp/backend/.env.example).
- **Opt-In Flag:** `LOCAL_DEV_SEED_USERS=true` (defaults to `false`).
- **Behavior:** Idempotently provisions (via `Service.ProvisionIdentity`) or synchronizes (via `ResolveLoginEmail` + `LocalTestProvider.SeedTestUser`) two synthetic `.test` accounts (`student` and `admin`) so `LocalTestProvider`'s in-memory state stays synchronized with `pmrg_dev` across `cmd/api` restarts.
- **No Production Role Changes:** Uses existing `student` and `admin` roles only.

---

## 8. Security Restrictions

`LOCAL_DEV_SEED_USERS=true` **fails closed** in both `config.LoadFromLookup` and `identity.SeedLocalDevUsers` unless ALL conditions hold:
1. `APP_ENV` is `local` or `test` (rejected in `staging` and `production`).
2. `AUTH_PROVIDER` is `local_test` (rejected with `supabase`).
3. `DATABASE_URL` targets a local host only (`ValidateLocalDatabaseURL`: `127.0.0.1`, `localhost`, `::1`).
4. No public seeding HTTP endpoint exists; no authentication, MFA (`aal2`), CSRF, or RBAC checks are bypassed; `SupabaseProvider` is untouched; no passwords are logged.

---

## 9. Authenticated API Verification Results

Executed live against `cmd/api` on `127.0.0.1:18080` backed by `pmrg_dev` (`AUTH_PROVIDER=local_test`, `LOCAL_DEV_SEED_USERS=true`): **23/23 checks passed**:

- Liveness & readiness: `GET /health` (`200`), `GET /api/v1/health` (`200`), `GET /ready` (`200`), `GET /api/v1/ready` (`200`).
- Unauthenticated & invalid credentials: `GET /api/v1/auth/me` (`401`), `POST /api/v1/auth/login` invalid (`401`).
- Candidate flow: `POST /api/v1/auth/login` (`200`), `GET /api/v1/auth/me` (`200`), candidate denied admin `PATCH /api/v1/admin/users/{id}/status` (`403`).
- CSRF & DPDP Privacy: `POST /api/v1/privacy/consents` without `X-CSRF-Token` (`403`), with CSRF (`201`), `GET /api/v1/privacy/consents` (`200`), `POST /api/v1/privacy/requests` (`201`), `GET /api/v1/privacy/requests` (`200`).
- Session revocation: `POST /api/v1/auth/logout` (`200`), subsequent `GET /api/v1/auth/me` (`401`).
- Admin & MFA (`aal2`) flow: `POST /api/v1/auth/login` (`200`), admin at `aal1` blocked (`403 MFA_REQUIRED`), `POST /api/v1/auth/mfa/enroll` (`200`), `POST /api/v1/auth/mfa/verify` (`200`), admin at `aal2` suspend/restore candidate (`200`, `200`), `POST /api/v1/auth/logout` (`200`).

*(Note: Authentication and MFA were verified via the simulated `local_test` provider; live Supabase Auth remains unverified.)*

---

## 10. Database Verification Results

Verified directly on `pmrg_dev`:
- `pmrg.schema_migrations`: `version = 3, dirty = f`.
- **8 tables** in `pmrg`: `app_users`, `audit_logs`, `consent_records`, `privacy_requests`, `schema_migrations`, `user_emails`, `user_roles`, `user_sessions`.
- **RLS:** `rowsecurity = t` on all 7 application tables with 9 `pmrg_app`-only policies and zero `PUBLIC`/`anon`/`authenticated` policies.
- **Grants:** `pmrg_app` has `INSERT, SELECT` only on `audit_logs` and `consent_records`.
- **Constraints & Indexes:** 7 foreign keys, 22 indexes.
- **Side Effects:** Synthetic `student` & `admin` rows in `app_users`/`user_roles`, 7 `user_sessions` (4 revoked), 5 `consent_records`, 2 `privacy_requests`, and 21 `audit_logs` rows across 8 action types.

---

## 11. Exact Test Results

| Check | Command | Passed | Failed | Skipped | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Formatting** | `gofmt -l .` | Pass (0 diffs) | 0 | 0 | Clean |
| **Module Integrity** | `go mod verify` | Pass | 0 | 0 | `all modules verified` |
| **Static Analysis** | `go vet ./...` | Pass | 0 | 0 | Clean |
| **Build** | `go build ./...` | Pass | 0 | 0 | All packages & binaries |
| **Unit Tests** | `go test -v -count=1 ./...` | **21** | **0** | **0** | Includes new `TestLoadFromLookup_LocalDevSeedSafeguards` & `TestSeedLocalDevUsers_RejectsUnauthorizedEnvironments` |
| **Integration Tests** | `go test -v -tags=integration -count=1 ./tests/integration/...` | **3** | **0** | **0** | Real `postgres:16-alpine` via Testcontainers |
| **Vulnerability Scan** | `govulncheck ./...` | Pass | 0 | 0 | `No vulnerabilities found.` |
| **Secret Scan** | `gitleaks` / `git status` | N/A (`gitleaks` not installed) | — | — | `gitleaks` unavailable on host; `git status` confirms no `.env` files |
| **Live API Verification** | Custom PowerShell suite vs `cmd/api` + `pmrg_dev` | **23** | **0** | **0** | Local `local_test` provider |

---

## 12. Frontend Handover Matrix

Recorded in [INTEGRATION_HANDOVER.md](INTEGRATION_HANDOVER.md) Section 6, covering `/internship`, `/register`, `/login`, `/verify-email`, `/forgot-password`, `/dashboard`, `/profile`, `/payments`, `/performance`, `/admin`, `/admin/slots`, `/admin/settings`, and `/contact` + Footer.

---

## 13. Supabase and Cashfree Integration Limitations

- **Supabase:** Hosted Supabase Auth, JWKS rotation, TOTP MFA, and Private Storage buckets remain unverified (`SUPABASE_URL`/keys unavailable locally).
- **Cashfree:** No Cashfree SDKs or payment adapters were installed in Sprint A0; Cashfree integration is scheduled for Sprint A4 using official Cashfree documentation once `BIZ-05..07` and `BIZ-09` credentials are cleared.

---

## 14. Changed File Inventory

- Documentation: [BRD.md](BRD.md), [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), [API_CONTRACTS.md](API_CONTRACTS.md), [DECISION_LOG.md](DECISION_LOG.md), [INTEGRATION_HANDOVER.md](INTEGRATION_HANDOVER.md), [SPRINT_A0_COMPLETION_REPORT.md](SPRINT_A0_COMPLETION_REPORT.md).
- Backend: [config.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/platform/config/config.go), [config_test.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/platform/config/config_test.go), [dev_seed.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/dev_seed.go), [dev_seed_test.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/internal/modules/identity/dev_seed_test.go), [main.go](file:///d:/sugaam/PMRG-Solution-Revamp/backend/cmd/api/main.go), [.env.example](file:///d:/sugaam/PMRG-Solution-Revamp/backend/.env.example).

---

## 15. Confirmation of Unchanged Corporate Website & Frontend

`git status` confirms zero modifications to `src/`, `public/`, `package.json`, `next.config.*`, or any corporate website/frontend files. No commits or pushes were made.

---

## 16. Sprint A1 Prerequisites and Remaining Stakeholder Blockers

- **Ready for Sprint A1 Engineering:** Local PostgreSQL (`pmrg_dev` at v3), `cmd/api` with `LOCAL_DEV_SEED_USERS=true`, and Sprint A1–A5 contracts are ready.
- **Stakeholder Blockers for Sprint A1:** `BIZ-01` (age/minors), `BIZ-02` (max tracks), `BIZ-03` (cohort seat consumption).
- **Stakeholder Blockers for Sprint A3/A4:** `BIZ-04` (slot rules/cutoff), `BIZ-05` (fee structure & amount), `BIZ-06` (coupons/refunds), `BIZ-09` (Cashfree credentials & meeting link policy).
