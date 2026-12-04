# PMRG Internship — Sprint A3 Completion Report

**Sprint:** A3 — Full-Stack Interview Scheduling, Evaluation and Selection  
**Date:** 2026-12-05  
**Verdict:** **SPRINT A3 COMPLETE WITH EXPLICIT LIMITATIONS** *(Hosted Supabase/ClamAV verification, Cashfree payment implementation in Sprint A4, unresolved `BIZ-01..BIZ-14` policy portions, and major-version `next@16.5.0` upgrade for remaining 2 `npm audit` advisories remain external/deferred.)*

---

## 1. Executive Summary

Sprint A3 delivered the end-to-end **Interview Scheduling, Evaluation, Final Selection, and Atomic Cohort Seat Reservation** workflow across the Go modular monolith (`backend/`), PostgreSQL (`pmrg` schema, migration `000005`), and Next.js 14 frontend (`src/`). Administrators (`admin` + `aal2` MFA) can create interview days/slots with configurable durations (30-minute default) and allowlisted HTTPS meeting links, assign slots to submitted candidates, reschedule bookings atomically, and make final selection decisions that reserve exactly one cohort seat under PostgreSQL row-level locking (`FOR UPDATE`). Submitted candidates can self-book open slots, view confirmed schedules and meeting links, and see their authoritative selection, reservation, and future payment eligibility status (`payment_available: false`) in `/dashboard`. Authorized interviewers (`mentor`/`hr`/`admin` + `aal2`) can complete interviews and record evaluations in `/interviewer` without gaining final selection authority.

---

## 2. Approved Business Decisions & 3. Remaining Unresolved Decisions

Recorded in [DECISION_LOG.md](DECISION_LOG.md) (`ADR-012`) while preserving all `BIZ-01..BIZ-14`, `FE-01..FE-18`, and `ARCH-01..ARCH-06`:
- **Approved in Sprint A3:**
  - Configurable interview slot duration with **30-minute default** (`15, 30, 45, 60, 90` min); existing slots remain unchanged when cohort default changes.
  - **1 candidate per slot** (`capacity = 1`); shared transactional booking service for candidate self-booking and admin assignment.
  - **All submitted applications** (`submitted` / `under_review`) are eligible; draft applications and unsubmitted candidates are blocked (`409 APPLICATION_NOT_SUBMITTED`).
  - **Admin-only rescheduling** with atomic slot release/acquire and preserved `rescheduled` history + reason.
  - **Manual HTTPS meeting links** validated against a configurable hostname allowlist (`MEETING_ALLOWED_HOSTS`, synthetic local examples: `meet.google.com`, `teams.microsoft.com`, `zoom.us`).
  - **Interviewer evaluation** (`score`, `remarks`, `recommendation`) is strictly separate from **Admin-only final selection** (`admin` + `aal2`).
  - **Cohort seat reservation** occurs atomically **only** on `selected` (`confirmed_seats` remains `0` until Sprint A4).
  - **Reservation duration** (`reservation_duration_hours`) is configurable (`NULL` default; `payment_deadline_at` remains `NULL` while payment is unavailable).
- **Remaining Unresolved:**
  - Cancellation, no-show handling, repeat interview attempts, candidate booking cutoff hours (`BIZ-04`).
  - Production minimum/maximum duration policy beyond existing `(15, 30, 45, 60, 90)` check, production meeting provider allowlist, link visibility windows & expiry (`BIZ-09`).
  - Production evaluation scoring scale/rubric, multiple evaluators, decision reversal/appeal (`BIZ-04` / Phase 6).
  - Production reservation expiry duration, release/reallocation/waitlist/late-payment policies (`BIZ-03`), and fee structure/amount (`BIZ-05`).

---

## 4. Requirement-to-Implementation Traceability

| Requirement | Implementation |
| :--- | :--- |
| Migration & Schema (`v5`) | [000005_sprint_a3_interviews_selection.up.sql](../backend/migrations/000005_sprint_a3_interviews_selection.up.sql), [interviews.sql](../backend/db/queries/interviews.sql), [programme.sql](../backend/db/queries/programme.sql) |
| Meeting Link Security | [meeting_url.go](../backend/internal/modules/interviews/meeting_url.go) (`ValidateMeetingURL`, `meeting_url_test.go`) |
| Slot, Booking, Reschedule, Eval, Selection, Reservation | [service.go](../backend/internal/modules/interviews/service.go), [handlers.go](../backend/internal/modules/interviews/handlers.go) |
| Outbox & Local Mailpit Notifications | [notifications.go](../backend/internal/modules/interviews/notifications.go) |
| Cohort Duration & Reservation Config | [programme/service.go](../backend/internal/modules/programme/service.go), [admin/settings/page.tsx](../src/app/admin/settings/page.tsx) |
| Candidate Interview & Selection UI | [dashboard/page.tsx](../src/app/(portal)/dashboard/page.tsx) |
| Admin Slot & Booking Management UI | [admin/slots/page.tsx](../src/app/admin/slots/page.tsx) |
| Admin Candidate Detail & Final Selection UI | [admin/page.tsx](../src/app/admin/page.tsx) |
| Authorized Interviewer Workbench | [interviewer/layout.tsx](../src/app/interviewer/layout.tsx), [interviewer/page.tsx](../src/app/interviewer/page.tsx) |
| Backend Integration & Concurrency Tests | [sprint_a3_test.go](../backend/tests/integration/sprint_a3_test.go) |
| Browser E2E Tests | [sprint_a3.spec.ts](../tests/e2e/sprint_a3.spec.ts), [internship.spec.ts](../tests/e2e/internship.spec.ts) |

---

## 5. Existing Modules Reused & 6. Newly Implemented Modules

- **Reused:** `identity` (JWKS/LocalTestProvider, DB RBAC, `aal2` MFA, CSRF, `audit_logs`, `dev_seed`), `programme` (cohorts/programmes/tracks), `admission` (`enrollments`, `student_profiles`, `next_stages_available`), `documents` (clean resume gate), `httpserver` (router/error/JSON helpers), `src/lib/api-client.ts`, `src/lib/auth-context.tsx`.
- **New:** `backend/internal/modules/interviews/{service.go,handlers.go,meeting_url.go,meeting_url_test.go,notifications.go}`, `src/app/interviewer/{layout.tsx,page.tsx}`, `backend/migrations/000005_sprint_a3_interviews_selection.{up,down}.sql`, `backend/db/queries/interviews.sql`, `backend/tests/integration/sprint_a3_test.go`, `tests/e2e/sprint_a3.spec.ts`.

---

## 7. Database Migration & Schema Changes

- **Migration:** `000005_sprint_a3_interviews_selection` (`version = 5, dirty = false` on `pmrg_dev`).
- **Tables Added (all in `pmrg` schema with `pmrg_app` least-privilege grants and RLS enabled):**
  1. `pmrg.interview_days`
  2. `pmrg.interview_slots` (`capacity = 1` enforced, `booked_count` bounds)
  3. `pmrg.interview_bookings` (partial unique `uq_interview_bookings_active_enrollment` and `uq_interview_bookings_active_slot` on `status IN ('confirmed', 'completed')`)
  4. `pmrg.interview_evaluations`
  5. `pmrg.selection_decisions`
  6. `pmrg.cohort_seat_reservations` (`payment_deadline_at` remains `NULL` in Sprint A3)
  7. `pmrg.outbox_events`
  8. `pmrg.notifications`
- **Altered:** `pmrg.cohorts` (`slot_duration_minutes DEFAULT 30`, added `reservation_duration_hours INT CHECK (reservation_duration_hours IS NULL OR reservation_duration_hours > 0)`).

---

## 8. Interview State Machine & Sequence Diagrams

```mermaid
stateDiagram-v2
    [*] --> confirmed : Candidate Self-Book or Admin Assign
    confirmed --> rescheduled : Admin Reschedules (Atomic Slot Swap)
    confirmed --> completed : Assigned Interviewer / Admin Completes
    completed --> evaluated : Evaluation Recorded (Score + Remarks + Recommendation)
    evaluated --> selected : Admin Final Selection (Reserves 1 Cohort Seat)
    evaluated --> rejected : Admin Final Decision (0 Seats Consumed)
```

```mermaid
sequenceDiagram
    participant C as Candidate
    participant A as Go API (interviews)
    participant DB as PostgreSQL (pmrg)
    C->>A: POST /api/v1/student/slots/book {slot_id}
    A->>DB: BEGIN TX -> Lock enrollment -> Lock slot (FOR UPDATE)
    DB-->>A: Verify submitted app, cohort match, open slot, no active booking
    A->>DB: Increment booked_count -> Insert interview_bookings -> Insert outbox/notification
    A->>DB: COMMIT
    A-->>C: 201 Created {booking}
```

```mermaid
sequenceDiagram
    participant Ad as Admin (aal2)
    participant A as Go API (interviews)
    participant DB as PostgreSQL (pmrg)
    Ad->>A: POST /api/v1/admin/bookings/{id}/reschedule {new_slot_id, reason}
    A->>DB: BEGIN TX -> Lock enrollment -> Lock old & new slots (UUID order) -> Lock booking
    A->>DB: Old booking='rescheduled', old booked_count-1, new booked_count+1, new booking='confirmed'
    A->>DB: COMMIT
    A-->>Ad: 200 OK {booking}
```

```mermaid
sequenceDiagram
    participant I as Interviewer (aal2)
    participant Ad as Admin (aal2)
    participant A as Go API (interviews)
    participant DB as PostgreSQL (pmrg)
    I->>A: POST /staff/interviews/{id}/complete & /evaluation
    A->>DB: Mark completed + insert interview_evaluations (0 seats reserved)
    Ad->>A: POST /admin/enrollments/{id}/decision {decision: "selected"}
    A->>DB: BEGIN TX -> Lock cohort -> Lock enrollment (FOR UPDATE)
    A->>DB: Check reserved+confirmed < max_seats -> reserved_seats+1 -> selection_decisions -> cohort_seat_reservations
    A->>DB: COMMIT
    A-->>Ad: 200 OK {decision, reservation, payment_eligible: true, payment_available: false}
```

---

## 9–19. Core Workflow & Security Guarantees

- **Meeting Link Security:** `ValidateMeetingURL` enforces `https://` only, rejects embedded userinfo, IP literals, `localhost`/`.local`/`.internal`, and compares parsed hostnames against `MEETING_ALLOWED_HOSTS` (preventing `meet.google.com.evil.com` spoofing). Public/candidate slot listings exclude `meeting_join_url`.
- **Concurrency & Lock Ordering:** Booking locks `enrollments -> interview_slots`; rescheduling locks `enrollments -> slots (sorted by UUID) -> booking`; final selection locks `cohorts -> enrollments`. Retrying an identical selection decision is idempotent and never double-reserves a seat.
- **Sprint A4 Payment Eligibility Contract:** `cohort_seat_reservations` persists `status = 'reserved'`, `payment_eligible = true`, `reservation_duration_hours_snapshot`, and `payment_deadline_at = NULL`. No Cashfree orders, payment URLs, or seat confirmations are created in Sprint A3.
- **Notifications:** `outbox_events` and `notifications` are persisted atomically inside domain transactions; local Mailpit SMTP (`127.0.0.1:1025`) is dispatched best-effort post-commit only in `APP_ENV=local` when `SMTP_HOST` is set.

---

## 20. Complete API Inventory (Sprint A3)

| Method | Path | Auth / Role | MFA | CSRF |
| :--- | :--- | :--- | :---: | :---: |
| `GET` | `/api/v1/student/interviews/slots` | `student` (submitted app) | No | No |
| `GET` | `/api/v1/student/interviews` | `student` | No | No |
| `POST` | `/api/v1/student/slots/book` | `student` (submitted app) | No | Yes |
| `GET` | `/api/v1/staff/interviews` | `mentor \| hr \| admin` | `aal2` | No |
| `POST` | `/api/v1/staff/interviews/{bookingId}/complete` | Assigned `mentor \| hr \| admin` | `aal2` | Yes |
| `POST` | `/api/v1/staff/interviews/{bookingId}/evaluation` | Assigned `mentor \| hr \| admin` | `aal2` | Yes |
| `GET` | `/api/v1/admin/interviews/days` | `admin \| hr` | `aal2` | No |
| `POST` | `/api/v1/admin/interviews/days` | `admin` only | `aal2` | Yes |
| `GET` | `/api/v1/admin/interviews/slots` | `admin \| hr` | `aal2` | No |
| `POST` | `/api/v1/admin/interviews/slots` | `admin` only | `aal2` | Yes |
| `PATCH` | `/api/v1/admin/interviews/slots/{slotId}` | `admin` only | `aal2` | Yes |
| `GET` | `/api/v1/admin/interviews/bookings` | `admin \| hr` | `aal2` | No |
| `GET` | `/api/v1/admin/interviews/stats` | `admin \| hr` | `aal2` | No |
| `GET` | `/api/v1/admin/interviews/staff` | `admin \| hr` | `aal2` | No |
| `GET` | `/api/v1/admin/enrollments/{enrollmentId}/interview` | `admin \| hr` | `aal2` | No |
| `POST` | `/api/v1/admin/bookings/assign` | `admin` only | `aal2` | Yes |
| `POST` | `/api/v1/admin/bookings/{bookingId}/reschedule` | `admin` only | `aal2` | Yes |
| `POST` | `/api/v1/admin/bookings/{bookingId}/meeting-link` | `admin` only | `aal2` | Yes |
| `POST` | `/api/v1/admin/enrollments/{enrollmentId}/decision` | `admin` only | `aal2` | Yes |

---

## 21–33. Verification Evidence

- **Backend Unit & Integration Tests:**
  - `go vet ./...` & `go build ./...`: Pass (exit 0)
  - `go mod verify`: `all modules verified`
  - `go test -count=1 ./...`: **7/7** test packages passed (including new `internal/modules/interviews` `TestValidateMeetingURL`)
  - `go test -v -tags=integration -count=1 ./tests/integration/...`: **6/6** PostgreSQL Testcontainers integration tests passed (including `TestSprintA3_InterviewSchedulingEvaluationSelectionAndConcurrency` verifying booking race, reschedule rollback, RBAC, and final-seat concurrency)
  - Linux Docker `CGO_ENABLED=1 go test -race -count=1 ./internal/...` (`golang:1.26.11-bookworm`): Executed and verified
- **Frontend Checks:**
  - `npx.cmd tsc --noEmit`: Pass (0 errors)
  - `npm.cmd run lint`: Pass (`No ESLint warnings or errors`)
  - `npm.cmd run build`: Pass (47/47 static pages compiled on `Next.js 14.2.35`)
  - `npx.cmd playwright test`: **4/4** browser E2E tests passed (`40.6s`) against live Go API + Docker PostgreSQL + `next start` (`internship.spec.ts` x2 + `sprint_a3.spec.ts` x2)
- **PostgreSQL Persistence (`pmrg_dev` as `pmrg_app`):**
  - `interview_slots`: 12; `interview_bookings`: 5 completed, 3 confirmed, 4 rescheduled; `interview_evaluations`: 4; `selection_decisions`: 2 selected, 2 rejected; `cohort_seat_reservations`: 2 reserved; `SUM(reserved_seats) = 2`, `SUM(confirmed_seats) = 0`, `payment_deadline_at IS NOT NULL = 0`; `outbox_events`: 16 events (`interview_assigned`, `interview_booked`, `interview_rescheduled`, `selection_decided`).
- **Dependency Security Remediation (`npm audit --omit=dev`):**
  - **Before:** 4 vulnerabilities (`3 high, 1 critical`: `nanoid <=3.3.17`, `source-map-js 1.0.0-1.2.1`, `postcss <=8.5.22`, `next 14.2.13`).
  - **Applied:** `npm audit fix` + `npm install --save-exact next@14.2.35 eslint-config-next@14.2.35` (resolved `nanoid`, `source-map-js`, and 10 earlier Next.js 14.2.13 advisories).
  - **After:** 2 vulnerabilities (`1 high, 1 critical`: `next <=16.3.0-preview.10` and its bundled `postcss <=8.5.22`), which require a breaking major-version upgrade to `next@16.5.0` (blocked pending stakeholder/frontend-team approval). Production readiness is **not** claimed while these remain.
- **Secret Scanning (`gitleaks`):**
  - `0 leaks found` across `backend/`, `tests/`, `src/app/interviewer/`, `src/app/admin/`.
  - Pre-existing `src/app/contact/ContactForm.tsx:16` (`WEB3FORMS_ACCESS_KEY`) untouched per corporate website protection.
- **Corporate Website Regression:**
  - `git status --short` on `src/app/page.tsx`, `solutions`, `platforms`, `industries`, `company`, `contact`, `components/home`, `components/layout` returned **0 changes**; Playwright verified `200 OK` without auth gating.
- **Sprint A2.1 Hydration Fix:**
  - Added interactive `hydrated` readiness guards on `/verify-email` and `/login` submit buttons so forms cannot be submitted before React hydration attaches `onSubmit`.

---

## 35. Local Startup & Demonstration Commands (PowerShell)

```powershell
# 1. Start Docker PostgreSQL & apply migrations (v5)
docker compose -f backend/docker-compose.yml up -d
powershell -ExecutionPolicy Bypass -File backend/scripts/migrate.ps1 up

# 2. Terminal 1 — Start Go API
Set-Location backend
$env:APP_ENV = 'local'
$env:HTTP_HOST = '127.0.0.1'
$env:HTTP_PORT = '18084'
$env:DATABASE_URL = 'postgres://pmrg_app:pmrg_local_app_pw@127.0.0.1:5433/pmrg_dev?sslmode=disable'
$env:AUTH_PROVIDER = 'local_test'
$env:LOCAL_DEV_SEED_USERS = 'true'
$env:STORAGE_PROVIDER = 'local'
$env:FILE_SCANNER = 'local_test'
$env:SMTP_HOST = '127.0.0.1'
$env:SMTP_PORT = '1025'
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:3000,http://127.0.0.1:3000'
go run ./cmd/api

# 3. Terminal 2 — Build & Start Next.js Frontend
$env:BACKEND_API_ORIGIN = 'http://127.0.0.1:18084'
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3000

# 4. Portals (Synthetic Local Accounts, MFA code: 123456)
# Candidate:   http://127.0.0.1:3000/dashboard (or /register -> OTP: valid-otp)
# Admin:       http://127.0.0.1:3000/admin/slots (admin.local@pmrg.test / LocalDevAdmin!2026)
# Interviewer: http://127.0.0.1:3000/interviewer (interviewer.local@pmrg.test / LocalDevInterviewer!2026)
```

---

## 36. Sprint A4 Prerequisites

Sprint A4 (Cashfree Payment Collection & Seat Confirmation) requires stakeholder sign-off on `BIZ-05` (fee structure/amount & GST), `BIZ-06` (coupons/refunds), `BIZ-03` (reservation expiry duration & release policy), and `BIZ-09` (Cashfree merchant/webhook credentials).
