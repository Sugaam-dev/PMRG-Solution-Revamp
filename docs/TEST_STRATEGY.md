# Test Strategy & Local Development Architecture — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment  

---

## 1. Local Development Environment Strategy

All local backend services run isolated on developer workstations via Docker Compose — **zero network calls to production or hosted Supabase production instances**.

### 1.1 Local Compose Services (`docker-compose.yml` — Phase 1)
1. **`postgres` (`postgres:16-alpine`, `127.0.0.1:5433->5432`)**: Isolated local relational DB initialized with `pmrg_migrator` and `pmrg_app` roles + schema `pmrg` (host port `5433` avoids host `5432` conflicts).
2. **`pgadmin` (`dpage/pgadmin4`, `:5050`)**: Pre-wired local DB inspection & query administration (disabled in prod).
3. **`mailpit` (`axllent/mailpit`, SMTP `:1025` / Web UI `:8025`)**: Captures all transactional outbox emails (OTP, meeting link, payment receipt, company email notification, contact inquiries) locally for manual & automated inspection.
4. **`clamav` (`clamav/clamav`, TCP `:3310`)**: Real antivirus daemon scanning uploaded files via `INSTREAM` (optional Compose profile `--profile security` on low-RAM laptops, mandatory in CI/integration security suites).
5. **`go-api` + `go-worker` (`:8080`)**: Local Go modular monolith running with `PAYMENT_PROVIDER=mock`, `MEETING_PROVIDER=mock`, `EMAIL_PROVIDER=smtp`.

*(Note: The Next.js frontend is maintained by a separate team; frontend browser execution is not required for backend acceptance testing.)*

---

## 2. Backend Testing Tiers (Mocked vs. Local Integration vs. Hosted Verification)

A critical architectural distinction prevents flaky, environment-coupled, or misreported tests. Every test report must explicitly distinguish which tier was executed:

| Test Suite Tier | Backing Infrastructure | What It Verifies | Where It Runs |
| :--- | :--- | :--- | :--- |
| **Tier 1: Go Unit Tests** | Pure Go (`go test -count=1 ./...`, plus `golang:1.26.11-bookworm` `-race`) with in-memory/interface mocks | Integer paise arithmetic, GST/coupon rounding, state machine preconditions, JWT claim parser edge cases (`HS256` rejection, leeway), webhook HMAC verification, enum mappers. | Every commit (`backend/scripts/verify-fast.ps1`) |
| **Tier 2: Real PostgreSQL Integration & Migration Tests** | **Testcontainers for Go** (`postgres:16-alpine` via `testcontainers-go` + `golang-migrate`) + Linux Docker `-race` (`golang:1.26.11-bookworm` against isolated disposable DB) | Up/down migration idempotency, all `sqlc` queries, DB `CHECK`/`UNIQUE`/FK constraints, `pmrg_app` least-privilege & RLS compatibility (verify DDL and `audit_logs` `UPDATE`/`DELETE` fail), atomic slot concurrency races, deadlock-free rescheduling, FY invoice sequences, idempotency replay, transactional outbox `FOR UPDATE SKIP LOCKED`, coupon `max_redemptions` race. | Every PR / CI (`backend/scripts/verify-all.ps1`) |
| **Tier 3: Local Provider, Worker & File Security Tests** | Docker Compose (`Mailpit` + `ClamAV` + Mock Gateway) | Real SMTP delivery + Mailpit HTTP API assertions; real EICAR malware string detection via ClamAV `INSTREAM`; full signed webhook roundtrip; worker retry & notification dispatch. | CI integration stage |
| **Tier 4: Supabase-Specific Verification** | **Local Supabase CLI (`supabase start`)** OR **Isolated Hosted Supabase Dev/Test Project** (dedicated throwaway project only) | End-to-end Supabase `ES256`/`RS256` JWKS verification + key rotation, GoTrue signup/OTP/recovery/MFA `aal2` factor upgrade, Supabase Storage private bucket signed upload/download URLs, and **PostgREST Data API isolation test** (verifying `anon` & `authenticated` JWTs receive `404`/`401` / 0 rows against `pmrg.*`). | Pre-merge / nightly / staging gate |
| **Tier 5: Backend API End-to-End & OpenAPI Contract Tests** | Go HTTP API + Test DB + Local Providers | Full HTTP API workflow tests across `/api/v1/*` (Registration -> Verification -> Slot -> Admin Selection -> Mock Checkout -> Webhook -> Company Email -> Evaluation -> Stipend -> Refund -> Credential), plus OpenAPI 3.1 contract validation. | Phases 2–8 CI |

> [!CAUTION]
> **Strict Production Isolation Guardrail:**
> - Integration tests must panic/abort immediately (`t.Fatal`) if `DATABASE_URL` or `SUPABASE_URL` does not match an ephemeral Testcontainers DSN, `localhost`/`127.0.0.1`, or an explicitly whitelisted CI test project identifier (`PMRG_TEST_ENV=ci_isolated`).
> - Live payment gateway keys and production SMTP credentials must NEVER be present in `.env.test` or test runners.

---

## 3. Mandatory Backend Test Coverage Domains

1. **Go Unit Tests:** Domain rules, financial arithmetic, state machine guards, JWT/HMAC parsers.
2. **Real PostgreSQL Integration Tests:** All `sqlc` queries, constraints, transactions, and rollbacks against `postgres:16-alpine`.
3. **Migration Verification:** Forward and rollback (`up`/`down`/`up`) migration cleanliness + role/RLS verification.
4. **API End-to-End Tests:** Multi-step HTTP API journeys through `/api/v1/*` with `HttpOnly` cookie and CSRF headers.
5. **Authentication & Authorization Tests:** JWKS `ES256`/`RS256` validation, `HS256`/`none` rejection, `tokens_valid_after` revocation, `aal2` MFA enforcement, dual-email login & enumeration parity.
6. **RBAC & IDOR Tests:** Automated matrix asserting every non-public endpoint against `anonymous`, `student (owner)`, `student (other - IDOR check)`, `mentor (aal1 vs aal2, assigned vs unassigned)`, `hr (aal2)`, and `admin (aal1 vs aal2)`.
7. **State Transition Tests:** Positive and negative transition checks for onboarding, bookings, payments, refunds, files, evaluations, and stipends.
8. **Concurrency & Transaction Tests (`-race`):**
   - Single-seat interview slot booking (10 concurrent callers -> 1 success, 9 `409`).
   - Deadlock-free concurrent slot rescheduling.
   - Coupon `max_redemptions = 1` concurrent checkouts (-> 1 reservation, others rejected).
   - Concurrent payment capture webhooks generating distinct sequential `invoice_sequences`.
   - Dual-worker outbox polling (`FOR UPDATE SKIP LOCKED` -> zero duplicate email deliveries).
9. **Financial Correctness Tests:** Integer paise precision, zero float usage, deterministic rounding, bounded refunds (`paid - refunded`), immutable `pricing_snapshots`.
10. **File Storage Security Tests:** Signed upload initiation/completion, MIME/size/magic-byte validation, EICAR malware rejection via ClamAV, `scan_status = 'clean'` download gate.
11. **Idempotency Tests:** `Idempotency-Key` replay parity and `webhook_events` deduplication.
12. **Worker & Notification Tests:** Transactional outbox dispatch, retry/backoff, and Mailpit delivery verification.
13. **OpenAPI Contract Verification:** Request/response payload validation against `backend/api/openapi.yaml`.

---

## 4. Frontend Browser Testing & Full-System Verification Boundary

- **Not a Backend Acceptance Requirement:** Frontend browser testing (e.g., Playwright E2E against Next.js UI, `npm run lint`, `npx tsc --noEmit`, `npm run build`) is **not** a backend implementation acceptance requirement.
- **Unverified Full-System Workflows:** Passing backend API end-to-end tests does **not** prove full-system browser integration. Complete application end-to-end verification requires the separate frontend team to integrate `src/` with `/api/v1` and execute browser-level verification against the running Go backend.
- **Documentation Requirement:** Frontend integration dependencies and unverified full-system workflows remain explicitly tracked in [docs/FRONTEND_ISSUE_REGISTER.md](FRONTEND_ISSUE_REGISTER.md) and [docs/INTEGRATION_HANDOVER.md](INTEGRATION_HANDOVER.md).
