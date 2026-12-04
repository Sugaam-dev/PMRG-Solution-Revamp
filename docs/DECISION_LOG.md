# Architecture & Business Decision Log — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
**Date:** 2026-12-04  

---

## 1. Accepted Architectural Decisions (ADRs)

| ADR ID | Decision | Context & Alternatives Considered | Rationale & Consequences |
| :--- | :--- | :--- | :--- |
| **ADR-001** | **Go Modular Monolith replacing Java/Spring Boot** | Original prompt assumed Java/Spring Boot; Phase 0 mandates Go + Chi + `pgx/v5` + `sqlc`. Microservices rejected as premature for single-company internship/corporate workload. | Single deployable binary/pair (`cmd/api`, `cmd/worker`) with explicit Go module boundaries and ACID cross-module PostgreSQL transactions. |
| **ADR-002** | **Go 1.26.11 Project Toolchain & Contract-First OpenAPI 3.1** | Host machine has `go1.25.0` (which is now EOL/affected by 32 stdlib CVEs in `govulncheck`). Official Go releases on `go.dev/dl` are `go1.27.4` and `go1.26.11`. | **Phase 1.1 Resolved:** `backend/go.mod` pins `go 1.26.11` (project-scoped `GOTOOLCHAIN` without altering host `C:\Program Files\Go`), `pgx/v5@v5.9.2`, `golang.org/x/text@v0.44.0`, `chi/v5@v5.5.0`, `migrate/v4@v4.19.1`, `testcontainers-go@v0.42.0`, and `golang:1.26.11-bookworm` for Linux CGO `-race` verification. `govulncheck ./...` reports 0 vulnerabilities. |
| **ADR-003** | **Exclude Redis in Phases 1–8** | Considered Redis for rate limiting, session blacklist, and job queues. | PostgreSQL handles durable idempotency, transactional outbox (`FOR UPDATE SKIP LOCKED`), webhook deduplication, and `tokens_valid_after` checks natively with ACID semantics; single-instance token bucket suffices for expected cohort scale. Revisit only if multi-pod horizontal scaling measures DB contention. |
| **ADR-004** | **Isolate Application Tables in `pmrg` Schema** | Placing tables in `public` exposes them to Supabase PostgREST Data API by default unless every table has careful RLS & revoked grants. | Keeping all 42 tables in non-exposed schema `pmrg` + revoking `anon`/`authenticated` access + enabling RLS deny-all prevents accidental browser-client Data API leaks. |
| **ADR-005** | **Separate `pmrg_migrator` and `pmrg_app` DB Roles** | Running runtime services with schema owner/migration credentials risks SQLi-to-DDL escalation or audit tampering. | `golang-migrate` executes exclusively under `pmrg_migrator`; Go runtime uses `pmrg_app` (no DDL, no `UPDATE`/`DELETE` on `audit_logs` or `consent_records`). |
| **ADR-006** | **Backend-Mediated Dual-Email Login + BFF `HttpOnly` Cookies** | Supabase Auth `auth.users` permits only 1 unique email per identity (`1:1`) and stateless JWTs survive `signOut()` until `exp`. Exposing a `/resolve-email` lookup endpoint would leak user existence (enumeration). | **Phase 2 Local Verified (`local_test` + Supabase Adapter):** `pmrg.user_emails` enforces global uniqueness across personal and `@pmrgsolution.com` emails; `/api/v1/auth/login` resolves alias server-side, sets `HttpOnly; SameSite=Lax` cookies (`Secure` in staging/prod) + CSRF double-submit protection; `pmrg.user_sessions` + `tokens_valid_after` handles same-second revocation (`ARCH-05`). Live Supabase verification pending. |
| **ADR-007** | **Integer Paise (`BIGINT` / `int64`) + Immutable Pricing Snapshots** | Floating-point rupees cause rounding drift; editing `AdminConfig.monthlyFee` today corrupts active student pricing. | All money stored strictly as integer paise (`INR`), rates in basis points (`bps`), frozen in `pmrg.pricing_snapshots` upon selection/checkout. |
| **ADR-008** | **Two-Phase Private File Storage + Mandatory ClamAV Scan** | Current frontend encodes <=2 MB resumes as Base64 in `localStorage` and silently drops >2 MB files while displaying PDFs in `<iframe>`. | Private Supabase Storage buckets (`upload-init` -> direct signed `PUT` -> `complete` -> ClamAV `INSTREAM` scan -> `clean` gate -> 60s signed download URL). Zero unscanned files served. |
| **ADR-009** | **PostgreSQL Transactional Outbox for Side Effects** | Firing emails, scan jobs, or notifications directly after DB commit risks lost events or inconsistent state on crashes. | `pmrg.outbox_events` committed atomically inside domain transactions and processed idempotently by `cmd/worker` via `FOR UPDATE SKIP LOCKED`. |
| **ADR-010** | **Separate Completion Certificates from PPO Offer Letters** | Existing `admin/page.tsx:720` merges `"Full-Time Offer + Certificate Issued"` into one status, contradicting `InternshipClientSections.tsx:260` promising completion certificates to all enrolled students. | Modeled as separate `credential_type` records (`completion_certificate`, `ppo_offer_letter`) in `pmrg.issued_credentials`. |
| **ADR-011** | **Admission Delivery Priority (`A0–A5`), Cashfree Gateway & Dual Interview Scheduling** | Prioritized delivery of Admission & Payment Management before post-admission onboarding/lifecycle (`Phase 4`/`6`); `BIZ-09` required gateway and meeting mode selection. | **Sprint A0 Approved:** Cashfree selected as payment gateway (`PaymentGateway` adapter + local mock, implemented in Sprint A4); payment strictly post-selection; fee structure/amount remain undecided (`BIZ-05`); interview scheduling supports both candidate booking and admin assignment with manual online meeting links (`Sprint A3`). |
| **ADR-012** | **Sprint A3 Interview, Evaluation, Selection & Reservation Rules** | Needed explicit boundaries for duration, slot capacity, rescheduling, meeting URLs, interviewer authority, and seat reservation without inventing `BIZ-03`/`BIZ-04`/`BIZ-09` production defaults. | **Sprint A3 Approved:** 30-min default cohort duration (`15/30/45/60/90` allowed); 1:1 slot capacity (`capacity=1`); all submitted candidates eligible (no unapproved shortlisting); shared transactional booking service for candidate self-booking & admin assignment; admin-only atomic rescheduling; HTTPS-only allowlisted meeting URLs; `mentor`/`hr`/`admin` (`aal2`) evaluation & recommendation separate from `admin`-only (`aal2`) final selection; atomic `cohort_seat_reservations` + `cohorts.reserved_seats` increment on `selected`; `reservation_duration_hours` configurable (`NULL` default, `payment_deadline_at = NULL` until Sprint A4). |

---

## 2. Pending Stakeholder Business Decisions (Blocking Specific Phases)

*(Full detail in `docs/BRD.md` Section 6)*

| ID | Decision Summary | Current Repo Assumption (Unverified) | Blocks |
| :--- | :--- | :--- | :--- |
| **BIZ-01** | 18+ only (exact calendar age, no parental consent); **reference-date policy open** | Terms says >=18; Privacy mentions under-18 parental consent | Sprint A1, Phase 8 |
| **BIZ-02** | Admin-configurable `max_tracks_selectable` (no hardcoded prod default); **scope (per programme vs application vs candidate) open** | Unlimited multi-select (`1..6`) in `/register` | Sprint A1 |
| **BIZ-03** | Registration/application/submission/interview do NOT consume seats; selection reserves, payment confirms; **reservation expiry/release/waitlist open** | `maxSeats` unused in frontend | Sprint A1, Sprint A3/A4 |
| **BIZ-04** | Interview slot capacity, duration, reschedule/cancel cutoff window & no-show policy (Candidate booking + Admin assignment approved) | Fixed 1:1 slots, no cancel/no-show UI | Phase 3 (Sprint A3) |
| **BIZ-05** | Fee structure & fee amount (undecided; do not assume `₹4,000/mo`) + GST inclusive vs exclusive + GSTIN/SAC | Proposed `₹4,000/mo`, no tax logic | Phase 5 (Sprint A4) |
| **BIZ-06** | Coupon applicability rules & full/partial refund policy matrix | `PMRG2026` 0% unused in checkout | Phase 5 (Sprint A4) |
| **BIZ-07** | Installment 2 due date trigger (if applicable), grace period, late fee & overdue restrictions | Month 2 or 3 dropdown; no restriction logic | Phase 5, Phase 6 |
| **BIZ-08** | Exact `attendancePercent` calculation formula | Manual numeric input in Admin UI | Phase 6 (Deferred) |
| **BIZ-09** | Cashfree merchant/webhook credentials & manual meeting link validation/expiry policies (**Cashfree** + **manual online links** approved) | Mock UI / text URL input (`PaymentCheckoutModal` mentions Razorpay/Cashfree) | Phase 3 / Sprint A3 (Meet), Phase 5 / Sprint A4 (Pay) |
| **BIZ-10** | Improvement track Month 5/6 reassessment eligibility for remaining stipend | Marketing text mentions reassessment for PPO | Phase 6 |
| **BIZ-11** | Stipend TDS/KYC rules & Installment 2 prerequisite for payout | Shared `stipendPaidMap` toggle in Admin UI | Phase 5, Phase 6 |
| **BIZ-12** | Completion certificate criteria, appeal deadline & override authority | Merged dropdown in Admin UI; no appeals | Phase 6 |
| **BIZ-13** | DPDP Grievance Officer identity & formal retention periods | Placeholder `"Required officer details must be inserted..."` | Frontend/Legal (`FE-14`), Phase 8 |
| **BIZ-14** | Manual IT vs automated Google Workspace/M365 company email provisioning | Manual Admin input in `/admin` | Phase 4 |


## ADR-013 · Sprint A4 admission payment

A4 implements one full INR fee per payment obligation and chooses explicit admin activation per selected enrolment as the operational trigger. Snapshot the active programme fee and current configured cohort reservation duration, then set the payment deadline from the committed availability time. Retain A3 reservations before activation and after expiration. Record verified late or additional payments without duplicate seat application. The fee lock-in point remains a proposed production policy. BIZ-03, BIZ-05, BIZ-06, BIZ-07 and BIZ-09 retain the remaining ownership and release decisions recorded in the BRD. BIZ-01–BIZ-14 and ARCH-01–ARCH-06 remain tracked.
