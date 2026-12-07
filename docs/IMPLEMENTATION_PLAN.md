# Backend Implementation Roadmap — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment  
**Execution Policy:** Backend-only implementation scope. Existing Next.js frontend (`src/`) is read-only and maintained by a separate team. Implementation begins in Phase 1 only after Phase 0.1 review and blocking stakeholder decisions for target phases are cleared.

---

## 1. Roadmap Overview

| Phase | Scope |
| :--- | :--- |
| **Phase 0** | Architecture, requirements and audit |
| **Phase 0.1** | Backend scope alignment |
| **Phase 1** | Go backend foundation and local infrastructure |
| **Phase 2** | Identity, authentication and authorization |
| **Phase 3** | Programme, registration and interview scheduling |
| **Phase 4** | Enrollment and student onboarding |
| **Phase 5** | Finance, payments, installments, coupons and refunds |
| **Phase 6** | Internship lifecycle, evaluations, stipends and credentials |
| **Phase 7** | Backend API contract verification and integration readiness |
| **Phase 8** | Backend security, comprehensive testing and deployment readiness |

---

## 2. Issue Documentation & Integration Handover Stream (Non-Backend)

All 18 frontend and corporate website findings (`FE-01` through `FE-18`) identified during Phase 0 are preserved and tracked in [docs/FRONTEND_ISSUE_REGISTER.md](FRONTEND_ISSUE_REGISTER.md) with explicit ownership (`BACKEND`, `FRONTEND`, `SHARED`, `BUSINESS/LEGAL`, `INFRASTRUCTURE`).

- **Backend Role:** Implement all server-side APIs, security controls, and state machines required for `SHARED` issues, and maintain `docs/FRONTEND_INTEGRATION_GUIDE.md` and `docs/INTEGRATION_HANDOVER.md`.
- **Frontend Role (Separate Team):** Execute `FRONTEND` and frontend-side `SHARED` remediations (`FE-01..FE-18`) in `src/` against the handed-over `/api/v1` contracts.
- **No Frontend Code Edits:** Backend phases never require or include edits to `src/`.

---

## 3. Backend Phase-Wise Implementation Plan

### Phase 0: Architecture, Requirements and Audit (Complete)
- **Scope:** Repository audit, defect verification, business-rule reconciliation, Go modular monolith design, schema/ERD, API contracts, state machines, security/auth feasibility, test strategy, initial roadmap.
- **Deliverables:** 12 docs under `docs/` + `AGENTS.md` + Phase 0 completion report.
- **Exclusions:** Zero Go backend code, zero frontend code edits, zero hosted Supabase mutations.

### Phase 0.1: Backend Scope Alignment (Current Phase)
- **Scope:** Align all documentation to a backend-only delivery scope; establish `BACKEND_SCOPE.md`, `FRONTEND_ISSUE_REGISTER.md`, `FRONTEND_INTEGRATION_GUIDE.md`, and `INTEGRATION_HANDOVER.md`; revise roadmap and test strategy; add permanent execution rules to `AGENTS.md`; record architecture consistency concerns.
- **Deliverables:** Scope alignment docs and updated `AGENTS.md` + Phase 0.1 completion report.
- **Exclusions:** Zero Go backend code, zero frontend code edits, zero dependency installs, zero DB/hosted Supabase mutations.

### Phase 1 & Phase 1.1: Go Backend Foundation, Local Infrastructure & Security Remediation (Complete)
- **Scope:** Go module initialization (`backend/`), `go 1.26.11` project toolchain + `golang:1.26.11-bookworm` Linux CGO `-race` container, Docker Compose local stack (PostgreSQL 16 on `:5433`, pgAdmin `:5050`, Mailpit `:1025/:8025`, optional ClamAV `--profile security`), standardized `migrate/migrate:v4.19.1` (`pmrg` schema + `pmrg_migrator`/`pmrg_app` roles + `pmrg.audit_logs` RLS & append-only enforcement), `sqlc` codegen pipeline, Chi HTTP server skeleton, structured `slog` logging, config validation, `/health` & `/ready`, OpenAPI 3.1 base spec (`redocly/cli` validated), and unified `verify-fast.ps1` / `verify-all.ps1` verification scripts.
- **Verified (Phase 1.1):** `gofmt`, `go mod verify`, `go vet`, unit tests, Testcontainers PostgreSQL integration tests (including `anon` & `authenticated` denials), Linux Docker `-race` unit + integration tests, `go build`, `sqlc generate`, `redocly/cli` OpenAPI validation, and `govulncheck ./...` (0 vulnerabilities).
- **Deferred:** ClamAV startup/scanning (`--profile security`) and `consent_records` enforcement remain deferred to Phases 2–3.

### Phase 2: Identity, Authentication and Authorization (Local Implementation Complete — Hosted Supabase Verification Pending)
- **Scope:** Interchangeable `auth.Provider` (`local_test` ephemeral `ES256` provider for local/test only; `supabase` GoTrue HTTP adapter verified via contract tests), `JWTVerifier` (`ES256`/`RS256`, bounded-cache `RemoteJWKS`), migration `000003_identity_and_consent` (`app_users`, `user_roles`, `user_emails`, `user_sessions`, `consent_records`, `privacy_requests`), dual-email alias resolution (`ARCH-02`), cross-system compensating identity provisioning (`ARCH-03`), same-second `user_sessions` + `tokens_valid_after` revocation (`ARCH-05`), append-only `consent_records` (`ARCH-06`), `HttpOnly` cookie BFF + CSRF + `aal2` MFA + DB RBAC middlewares, and `/api/v1/auth/*`, `/api/v1/privacy/*`, `/api/v1/admin/users/*`.
- **Hosted Backlog:** Live Supabase Auth/JWKS/MFA integration remains pending hosted project provisioning (`docs/SUPABASE_INTEGRATION_CHECKLIST.md`).

### Phase 3: Programme, Registration and Interview Scheduling
- **Scope:** `cohorts`, `tracks`, `programme_faqs`, `interview_days`, `interview_slots`, `interview_bookings`, public endpoints (`/public/programme`, `/public/slots`, `/public/contact`, `/public/newsletter`), transactional outbox worker (`Mailpit` email delivery), `MeetingProvider` interface + manual/mock adapters, `documents` module (Supabase Private Storage signed upload URLs + ClamAV `INSTREAM` scan worker + signed download URLs), student slot booking/rescheduling/cancellation, admin slot/day CRUD, registration + atomic slot compensation handling.
- **Dependencies:** Phase 2 + stakeholder decisions `BIZ-01`, `BIZ-02`, `BIZ-03`, `BIZ-04`, `BIZ-09` (meeting mode).
- **Deliverables:** `programme`, `scheduling`, `documents`, `notifications` modules + ClamAV scan worker + outbox dispatcher.
- **Tests:** Concurrent slot booking race test (10 goroutines booking 1-seat slot -> exactly 1 succeeds, 9 get `409 SLOT_CAPACITY_EXHAUSTED`); deadlock-free concurrent reschedule test; EICAR malware test blocking download (`403/409`); idempotency replay test.
- **Acceptance Criteria:** Atomic capacity invariants verified under concurrency; unscanned/infected files strictly unretrievable.
- **Exclusions:** Selection -> Payment -> Company email unlock; frontend UI changes.
- **Release Blockers:** `BIZ-01`..`BIZ-04`, `BIZ-09` (Meeting).

### Phase 4: Enrollment and Student Onboarding
- **Scope:** Admin student list/create/inspect/update (`/admin/students`), interaction decision workflow (`selected | rejected | no_show`), `email_provisioning_jobs` queue & admin/provider completion (`/company-email`), `onboarded` portal unlocking, student `/dashboard` and `/profile` APIs (with AES-GCM encrypted payout fields).
- **Dependencies:** Phase 3 + `BIZ-03`, `BIZ-14`.
- **Deliverables:** `onboarding` module + admin student management APIs + company email provisioning state machine.
- **Tests:** Onboarding state machine transition tests (negative transitions rejected); company email collision against existing personal email rejected; mentor vs HR vs Admin dossier redaction tests (mentors cannot read payout bank details).
- **Acceptance Criteria:** Full backend lifecycle from registration -> booking -> selection -> email provisioning -> onboarded verified via API tests (with Phase 5 payment hook mocked until Phase 5 lands).
- **Exclusions:** Live payment processing, stipend payouts, frontend UI changes.
- **Release Blockers:** `BIZ-14` (manual vs workspace SDK).

### Phase 5: Finance, Payments, Installments, Coupons and Refunds
- **Scope:** Integer paise pricing engine (with reconciled deterministic rounding rule), `coupons` + `coupon_redemptions`, immutable `pricing_snapshots`, `installments`, `PaymentGateway` interface + deterministic `mock` gateway, `/payments/quote` & `/payments/checkout`, signed webhook handler (`/webhooks/payments/{provider}`), `webhook_events` replay/dedup, duplicate capture handling, late payment reconciliation, bounded `refunds`, FY sequential `invoice_sequences`, `stipend_payouts` payout ledger mechanics.
- **Dependencies:** Phase 4 + **mandatory stakeholder commercial approvals `BIZ-05`, `BIZ-06`, `BIZ-07`, `BIZ-09` (gateway selection), `BIZ-11`**.
- **Deliverables:** `finance` module + deterministic mock gateway + webhook verifier + invoice generator.
- **Tests:** Integer paise & GST rounding unit tests (no floats); concurrent coupon `max_redemptions` race test; duplicate webhook delivery & duplicate capture tests; concurrent invoice generation uniqueness test; refund over-limit rejection test (`paid - refunded`).
- **Acceptance Criteria:** Zero monetary drift; 100% idempotent checkout/webhooks/refunds; Installment 1 capture triggers `paid_awaiting_email` + `email_provisioning_jobs`.
- **Exclusions:** Live production gateway credentials (only enabled upon explicit gateway approval & compliance review); frontend UI changes.
- **Release Blockers:** `BIZ-05`, `BIZ-06`, `BIZ-07`, `BIZ-09` (Payment Gateway).

### Phase 6: Internship Lifecycle, Evaluations, Stipends and Credentials
- **Scope:** `attendance_records`, `weekly_work_logs`, immutable `rubric_versions`/`rubric_criteria` (weights = 100), `evaluations`/`evaluation_scores`, Month-3 PPO/Improvement gating, `evaluation_appeals`, Month 5/6 reassessments, `enrollment_milestones` verification, per-student Months 4–6 `stipend_payouts` approval/disbursement, `issued_credentials` (separate `completion_certificate` & `ppo_offer_letter` PDFs in private storage).
- **Dependencies:** Phase 5 + `BIZ-08`, `BIZ-10`, `BIZ-11`, `BIZ-12`.
- **Deliverables:** `internship` module + credential PDF generator.
- **Tests:** Rubric version immutability test (editing cohort rubric does not alter historical finalized evaluations); score > criterion weight rejection; stipend eligibility gate (requires PPO + attendance + Installment 2 paid + payout info); appeal revision recalculation test.
- **Acceptance Criteria:** End-to-end 6-month student lifecycle works via backend APIs for both PPO and Improvement pathways without hardcoded thresholds.
- **Exclusions:** Frontend UI integration.
- **Release Blockers:** `BIZ-08`, `BIZ-10`, `BIZ-11`, `BIZ-12`.

### Phase 7: Backend API Contract Verification and Integration Readiness
- **Scope:**
  - OpenAPI 3.1 contract validation (`backend/api/openapi.yaml` against live Chi handlers and DTOs).
  - API request and response consistency audit across all `/api/v1/*` endpoints.
  - Authentication & BFF cookie/CSRF integration guidance.
  - Error response standardization (`code`, `message`, `details`, `request_id`).
  - Pagination and filtering contract verification.
  - File upload (`upload-init` -> `PUT` -> `complete`) and download (`download-url`) integration guidance.
  - Comprehensive API workflow testing (registration -> onboarding -> payments -> evaluations -> stipends -> credentials).
  - Frontend dependency mapping against `docs/FRONTEND_ISSUE_REGISTER.md` (`FE-01..FE-18`).
  - Formal integration handover (`docs/FRONTEND_INTEGRATION_GUIDE.md` and `docs/INTEGRATION_HANDOVER.md`).
- **Dependencies:** Phases 1–6 API stability.
- **Deliverables:** Validated OpenAPI 3.1 spec, API workflow test suite, finalized `FRONTEND_INTEGRATION_GUIDE.md` & `INTEGRATION_HANDOVER.md`.
- **Tests:** OpenAPI schema validation tests, full API workflow integration tests, error/pagination/filtering contract tests.
- **Acceptance Criteria:** 100% OpenAPI contract parity; all backend API workflows verified; integration handover package complete for the separate frontend team.
- **Exclusions:** **Zero frontend source code changes** in `src/`; no browser E2E execution required for backend acceptance.
- **Release Blockers:** Unresolved `BIZ-13` (if DPDP privacy request metadata requires legal copy alignment).

### Phase 8: Backend Security, Comprehensive Testing and Deployment Readiness
- **Scope:** Backend penetration/OWASP verification (IDOR, CSRF, JWT alg confusion, webhook replay, malware upload, state-machine bypass attempts), load/concurrency benchmarks on slot booking & checkout, Supabase hosted staging setup (schema `pmrg`, PostgREST exposure disabled, RLS verified, least-privilege `pmrg_app` vs `pmrg_migrator`), backup/restore drill, retention & DPDP erasure verification, observability dashboards & deployment runbooks.
- **Dependencies:** Phase 7 complete + all `BIZ-01..BIZ-14` signed off for production readiness.
- **Deliverables:** Backend security verification report, staging migration rehearsal logs, production backend deployment runbook.
- **Tests:** Staging Supabase Auth/Storage integration tests, `govulncheck` vulnerability scan, DPDP erasure dry-run, concurrency/load benchmarks. *(Full-system browser E2E remains documented as an external cross-team integration dependency.)*
- **Acceptance Criteria:** Zero critical/high backend vulnerabilities; zero unapproved mock providers in production config; stakeholder backend production sign-off.
- **Release Blockers:** Any unresolved `BIZ-*` decision, missing gateway KYC/approval, or unverified hosted Supabase staging config.

---

## 4. Prioritized Admission Delivery Milestone (Sprints A0–A5)

> [!IMPORTANT]
> **Delivery Priority Overlay (Not a Phase Replacement):** `Sprint A0` through `Sprint A5` represent the **approved delivery priority** for the first major milestone (**Internship Admission and Payment Management**). They retain full traceability to `Phase 0`–`Phase 8` and do not replace the original phase identifiers. Internship onboarding (`Phase 4` post-payment email provisioning / portal unlock) and subsequent lifecycle features (`Phase 6`) are **deferred** until `Sprint A5` is accepted.

**Approved Admission Sequence:**  
`Registration → Application → Interview Scheduling → Interview Evaluation → Selection → Payment Eligibility → Verified Payment → Admission Completion`

Candidates must **not** be required to pay before registration or interview, and payment initiation must be blocked for candidates who are not selected.

### Sprint A0 — Local Environment Readiness and Roadmap Alignment (Current Sprint)
- **Scope:** Update approved business decisions (`BRD.md`), roadmap (`IMPLEMENTATION_PLAN.md`), API/architecture planning (`API_CONTRACTS.md`, `DECISION_LOG.md`), and handover matrix (`INTEGRATION_HANDOVER.md`); safely apply migration `000003` to local `pmrg_dev`; add development-only synthetic user seeding for `local_test`; verify authenticated backend API workflows locally.
- **Exclusions:** No implementation of programme registration, interview scheduling, payments, or onboarding; no `src/` edits; no hosted resource mutations.

### Sprint A1 — Programme and Candidate Registration
- **Scope:** Programme, track, and cohort management (`cohorts`, `tracks`, `programme_faqs`); candidate registration (`POST /api/v1/auth/register`), account creation and email verification, candidate profile and application persistence (`student_profiles`, `enrollments`, `enrollment_tracks`), required document handling (`stored_files` + ClamAV), and candidate-facing registration/application read APIs.
- **Blockers / Prerequisites:** `BIZ-01` (age/minors), `BIZ-02` (max tracks), `BIZ-03` (cohort seat consumption).

### Sprint A2 — Admin Registration Management
- **Scope:** Authorized candidate listing (`GET /api/v1/admin/students`), candidate registration details (`GET /api/v1/admin/students/{enrollmentId}`), search, filters, and pagination, registration statistics, application review, and administrative audit events.
- **Access & Source:** Requires `admin`/`hr` role + `aal2` MFA; reads from the same authoritative `pmrg` tables used by candidate views.

### Sprint A2.1 — Internship Frontend Integration & Browser E2E Verification
- **Scope:** Authorized internship-specific Next.js integration (`next.config.mjs` same-origin `/api/v1` rewrite, `src/lib/api-client.ts`, `HttpOnly` cookie `AuthProvider`, `/internship`, `/register`, `/verify-email`, `/login` + `aal2` MFA, `/forgot-password`, `/profile` + 2-phase resume upload, `/dashboard`, `/admin`, `/admin/settings`), removal of completed-stage `localStorage`/mock data, and Playwright browser E2E verification against live Go API + PostgreSQL (`pmrg_dev`).
- **Protection Boundary:** Corporate website, marketing pages, and `src/app/contact/ContactForm.tsx` remain untouched.

### Sprint A3 — Interview and Selection Management
- **Scope:** Interview day/slot creation (`interview_days`, `interview_slots`), **candidate slot booking** (`POST /api/v1/student/slots/book`), **admin slot assignment** (`POST /api/v1/admin/bookings/assign`), concurrency and capacity protection, **online interviews with manually supplied meeting links**, interview scheduling/rescheduling, candidate and admin interview views, interview evaluation and selection decisions (`selected | rejected | no_show`), notifications (`outbox_events`), and audit events.
- **Blockers / Prerequisites:** `BIZ-04` (slot duration, booking cutoff, capacity, cancellation/reschedule rules), `BIZ-09` (meeting link validation/expiry policies).

### Sprint A4 — Cashfree Payment Management
- **Scope:** Payment eligibility strictly after successful selection; approved fee configuration; payment order creation; **Cashfree** provider adapter (following official Cashfree documentation when Sprint A4 begins) + local deterministic mock provider; payment verification; webhook signature validation; idempotency and replay protection (`webhook_events`, `idempotency_records`); duplicate payment prevention; payment reconciliation; candidate payment history; admin payment management; payment receipts; admission status transition based on approved rules.
- **Strict Rules:** Do **not** define production fee amounts or fee categories without stakeholder approval; do **not** assume payment is a registration fee, programme fee, or installment until `BIZ-05` is approved. All money in integer paise (`int64`/`BIGINT`, `INR`).
- **Blockers / Prerequisites:** `BIZ-05` (fee structure & amount, GST), `BIZ-06` (coupons/refunds), `BIZ-07` (if installment model applies), `BIZ-09` (Cashfree merchant/KYC/webhook credentials).

### Sprint A5 — Admission Completion and Verification
- **Scope:** Candidate admission dashboard APIs; admin admission dashboard APIs; end-to-end registration → interview → selection → payment lifecycle verification; security and authorization testing (IDOR, CSRF, `aal2`, webhook replay); database consistency testing; updated frontend compatibility matrix; API integration handover; hosted Supabase and Cashfree verification checklist; explicit acceptance gate before onboarding (`Phase 4` post-admission & `Phase 6`).

### 4.1 Admission Sprint Traceability Matrix

| Admission Sprint | Original Phase(s) | BRD Requirements | Planned Database Tables (`DATABASE_SCHEMA.md`) | API Contracts (`API_CONTRACTS.md`) |
| :--- | :--- | :--- | :--- | :--- |
| **Sprint A0** | Phase 1, Phase 2 (Readiness) | Sec 3, Sec 7 (`BIZ-04`, `BIZ-05`, `BIZ-09` updates) | Existing 7 tables (`000001..000003`: `audit_logs`, `app_users`, `user_roles`, `user_emails`, `user_sessions`, `consent_records`, `privacy_requests`) | Existing 19 paths (`/health`, `/ready`, `/auth/*` except `/register`, `/privacy/*`, `/admin/users/*`) |
| **Sprint A1** | Phase 2 (`/register`), Phase 3 (Programme/Docs), Phase 4 (Profile schema) | Sec 4.1, Sec 4.3 (`BIZ-01..03`) | `cohorts`, `tracks`, `programme_faqs`, `stored_files`, `student_profiles`, `enrollments`, `enrollment_tracks`, `outbox_events` | `GET /public/programme`, `POST /auth/register`, `POST /files/upload-init`, `POST /files/{id}/complete`, `GET /files/{id}/download-url`, candidate registration/application read APIs |
| **Sprint A2** | Phase 4 (Admin Student Read/Review) | Sec 2, Sec 3, Sec 7.1 (#8, #10) | Reads/updates `enrollments`, `student_profiles`, `enrollment_tracks`, `stored_files`, `audit_logs` | `GET /admin/students` (search/filter/pagination + stats), `GET /admin/students/{enrollmentId}` |
| **Sprint A3** | Phase 3 (Scheduling), Phase 4 (Selection) | Sec 4.2, Sec 7.1 (#6, #7, #8, #9, #10), `BIZ-04`, `BIZ-09` | `interview_days`, `interview_slots`, `interview_bookings`, `outbox_events`, `notifications`, `audit_logs` | `GET /public/slots`, `POST /student/slots/book`, `POST /student/slots/reschedule`, `POST /student/slots/cancel`, `GET/POST/PATCH/DELETE /admin/cohorts/{id}/days*` & `/admin/slots*`, `POST /admin/bookings/assign`, `POST /admin/bookings/{id}/meeting-link`, `POST /admin/bookings/{id}/reschedule`, `POST /admin/bookings/{id}/decision`, candidate & admin interview read APIs |
| **Sprint A4** | Phase 5 (Finance & Payments) | Sec 4.4, Sec 7.1 (#1–#5, #8–#10), `BIZ-05..07`, `BIZ-09` | `pricing_snapshots`, `installments` (or approved fee schedule), `coupons`, `coupon_redemptions`, `payment_attempts`, `refunds`, `invoice_sequences`, `webhook_events`, `idempotency_records` | `POST /student/payments/quote`, `POST /student/payments/checkout` (or Cashfree order creation), `GET /student/payments`, `GET /student/payments/invoices/{id}`, `POST /webhooks/payments/cashfree`, admin payment read/reconciliation/refund APIs |
| **Sprint A5** | Phase 7 & Phase 8 (Admission Gate) | Sec 7.1 (#8–#12), `BIZ-13` | All admission tables above | Candidate & admin admission dashboard APIs, `openapi.yaml` parity, integration handover, Supabase + Cashfree hosted checklists |
| **Deferred (Post-Admission)** | Phase 4 (Company Email/Unlock), Phase 6 (Internship Lifecycle) | Sec 4.3 (#4–#6), Sec 4.5 (`BIZ-08`, `BIZ-10..12`, `BIZ-14`) | `email_provisioning_jobs`, `attendance_records`, `weekly_work_logs`, `rubric_versions`, `rubric_criteria`, `evaluations`, `evaluation_scores`, `evaluation_appeals`, `milestones`, `enrollment_milestones`, `stipend_payouts`, `issued_credentials` | `POST /admin/students/{id}/company-email`, `/student/work-logs`, `/student/performance`, `/student/milestones/*`, `/staff/*`, `/admin/evaluations/*`, `/admin/stipends/*`, `/admin/credentials` |


## Sprint A4 delivery record

See [Sprint A4 implementation plan](SPRINT_A4_IMPLEMENTATION_PLAN.md), [completion report](SPRINT_A4_COMPLETION_REPORT.md) and the [Cashfree checklist](CASHFREE_INTEGRATION_CHECKLIST.md). A4 uses the approved post-selection admission payment scope, with a versioned INR fee, explicit deadline activation, provider reconciliation and atomic seat confirmation. A5 remains a separate milestone.
