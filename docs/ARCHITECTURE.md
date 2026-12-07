# Architecture Overview — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
**Target Stack:** Next.js 14 Presentation Layer + Go Modular Monolith + PostgreSQL (`pgx/v5` + `sqlc` + `golang-migrate`) + Supabase Auth & Private Storage  

---

## 1. Architectural Direction & Rationale

The original backend proposal targeted Java/Spring Boot. Phase 0 reconciles and redesigns the backend onto **Go** using a **modular monolith** architecture while preserving the existing Next.js 14 frontend (`src/`) as the presentation layer.

### Why Go Modular Monolith?
- **Strong Domain Boundaries Without Distributed Complexity:** All 9 business modules run in a single deployable Go service (`cmd/api` + `cmd/worker` or combined binary) communicating via explicit Go interfaces and PostgreSQL transactions—eliminating distributed transactions across registration, slot locking, payments, and onboarding.
- **Type-Safe Persistence Without ORM Magic:** `sqlc` compiles explicit PostgreSQL queries into strongly typed Go structs over `pgx/v5`, keeping every `FOR UPDATE`, `SKIP LOCKED`, `BIGINT` paise calculation, and constraint transparent.
- **Explicit Concurrency Control:** Critical operations (atomic interview slot claiming, sequential invoice numbering, idempotency locks, transactional outbox polling) execute inside serializable/row-locked PostgreSQL transactions.
- **Zero Forbidden Stack Elements:** No Java, Spring Boot, Hibernate, Maven, Prisma, or Next.js backend business logic.

---

## 2. Verified Technology Stack & Compatibility Findings

| Component | Selection | Verified Version / Requirement | Local Environment Status (`2026-12-04`) | Notes & Compatibility Constraints |
| :--- | :--- | :--- | :--- | :--- |
| **Language** | Go | `go1.25.0` installed locally (`windows/amd64`) | Installed (`C:\Program Files\Go\bin\go.exe`) | **Important:** Several 2026 ecosystem packages (`testcontainers-go v0.45.0`, `huma/v2` latest, `oapi-codegen/v2` latest) bumped their `go.mod` directive to `go 1.26.0`. Phase 1 must either upgrade Go toolchain to `1.26.x+` OR pin `go 1.25`-compatible versions (`testcontainers-go@v0.42.0` + contract-first OpenAPI 3.1 YAML). |
| **HTTP Router** | `github.com/go-chi/chi/v5` | `v5.5.0` (min Go 1.22+) | Resolved via Go module registry | Zero third-party deps; hardened `RedirectSlashes`; idiomatic `net/http` middleware stack. |
| **PostgreSQL Driver** | `github.com/jackc/pgx/v5` | `v5.13.0` (min Go 1.25+) | Compatible with `go1.25.0` | Supports `pgxpool`, binary protocol, `pgtype`, and advisory/row locks. |
| **SQL Codegen** | `sqlc` (`sqlc-dev/sqlc`) | `v1.31.1` | `NOT FOUND` locally | Install in Phase 1 (`go install` or binary) before generating DB layer. |
| **Migrations** | `golang-migrate` (`migrate/v4`) | `v4.20.1` (`migrate` binary `dev` installed) | Installed (`C:\Users\hp\go\bin\migrate.exe`) | Re-install release `v4.20.1` with `-tags 'postgres'` if local build lacks postgres driver; verify via `migrate -version`. |
| **JWT / JWKS** | `golang-jwt/jwt/v5` + `MicahParks/keyfunc/v3` | `jwt/v5 v5.3.1` (Go 1.21+); `keyfunc/v3` (Go 1.25.0+) | Compatible with `go1.25.0` | Verifies asymmetric `ES256`/`RS256` Supabase JWTs via `/.well-known/jwks.json` with `kid` caching & rotation. |
| **Validation** | `go-playground/validator/v10` | `v10.30.6` | Compatible | Combined with domain-level validation in Go handlers/services. |
| **OpenAPI** | OpenAPI 3.1 Contract-First YAML | N/A | Spec-first (`api/openapi.yaml`) | Served at `/api/v1/openapi.yaml` and `/api/v1/docs` (non-prod or protected). Avoids Go 1.26 lock-in of latest `huma`/`oapi-codegen`. |
| **Testcontainers** | `testcontainers-go/modules/postgres` | `v0.42.0` (Go 1.25) or `v0.45.0` (requires Go 1.26) | Docker `29.2.1` + Compose `v5.1.0` installed | Use `postgres:16-alpine` (matching Supabase PostgreSQL 16/17 features). |
| **Frontend** | Next.js / React / TypeScript | `next 14.2.13`, `react 18.3.1`, `node v22.18.0` | `node_modules` NOT installed locally | Preserved as presentation layer; `npm run lint` / `tsc` could not run in Phase 0 due to absent `node_modules`. |
| **Hosted Platform** | Supabase (PostgreSQL, Auth, Private Storage) | Hosted Supabase | No CLI (`supabase`) locally; zero hosted modifications in Phase 0 | Application tables isolated in `pmrg` schema away from PostgREST `public` exposure. |
| **Local Tools** | Docker, pgAdmin, Mailpit, ClamAV | Docker `29.2.1`, Compose `v5.1.0` | `psql`, `supabase`, `clamscan` not on host PATH (run via Docker containers) | Isolated local dev stack via `docker-compose.yml`. |

---

## 3. Redis Justification Assessment

Per mandatory architecture rules (**"Redis only where justified by actual requirements"**), **Redis is EXCLUDED from Phases 1–8**:

| Capability | Without Redis (PostgreSQL + Go In-Process) | When Redis Would Become Justified |
| :--- | :--- | :--- |
| **Idempotency Keys** | `pmrg.idempotency_records` in PostgreSQL provides ACID guarantees paired atomically with business state transitions (Redis cannot participate in a PostgreSQL transaction). | Never for financial idempotency (PostgreSQL ACID is strictly superior). |
| **Transactional Outbox & Locking** | `pmrg.outbox_events` with `SELECT ... FOR UPDATE SKIP LOCKED` + `pg_advisory_lock`. | > 5,000 events/sec sustained background throughput. |
| **Rate Limiting** | In-memory token bucket (`golang.org/x/time/rate`) on single Go instance + PostgreSQL sliding window / Supabase Auth built-in rate limits + edge reverse proxy/WAF. | Multi-replica horizontal scaling (>2 Go API pods) needing shared sub-second rate counters. |
| **Session Revocation Check** | Short Supabase JWT TTL (5–15 min) + lightweight indexed lookup on `pmrg.app_users.tokens_valid_after` / `session_revocations` (or tiny Go TTL cache invalidated on logout/revoke). | > 5,000 req/sec where primary-DB PK lookup adds measurable p99 latency. |

---

## 4. Architecture Diagrams

### Diagram 1: System Context

```mermaid
flowchart LR
    Visitor["Public Visitor / Prospective Student"]
    Student["Enrolled Student / Intern"]
    Staff["Admin / HR / Mentor"]

    NextWeb["Next.js 14 Web Frontend\n(Corporate Site + Portal + Admin UI)"]
    GoAPI["PMRG Go Modular Monolith\n(/api/v1 + Outbox Worker)"]

    SupaAuth["Supabase Auth\n(JWKS, Password, OTP, MFA TOTP)"]
    SupaDB["PostgreSQL Database\n(Hosted Supabase / Local Docker)"]
    SupaStorage["Supabase Storage\n(Private Buckets)"]
    PayGW["Payment Gateway\n(Provider Interface / Mock)"]
    EmailSvc["Email Provider\n(SMTP / Mailpit / Provider API)"]
    MeetSvc["Meeting Provider\n(Provider Interface / Manual)"]
    ClamAV["Malware Scanner\n(ClamAV Daemon)"]

    Visitor --> NextWeb
    Student --> NextWeb
    Staff --> NextWeb

    NextWeb -- "HTTPS JSON + HttpOnly Cookies + CSRF" --> GoAPI
    NextWeb -- "Direct Signed PUT Upload (Presigned URL)" --> SupaStorage

    GoAPI -- "JWKS + Auth Admin/Token API" --> SupaAuth
    GoAPI -- "pgx/v5 (pmrg schema)" --> SupaDB
    GoAPI -- "Signed Upload/Download URLs (Service Role)" --> SupaStorage
    GoAPI -- "Orders / Refunds" --> PayGW
    PayGW -- "Signed Webhooks (HTTPS)" --> GoAPI
    GoAPI -- "Transactional Outbox Emails" --> EmailSvc
    GoAPI -- "Create / Update Meetings" --> MeetSvc
    GoAPI -- "Stream File Scan" --> ClamAV
```

### Diagram 2: Container Architecture

```mermaid
flowchart TB
    subgraph ClientTier["Browser / Client Tier"]
        Browser["Next.js App Router Client\n(Corporate Pages, /register, /dashboard, /admin)"]
    end

    subgraph EdgeTier["Reverse Proxy / Next.js Edge"]
        NextServer["Next.js 14 Server\n(SSR Marketing Pages + Static Assets)"]
        Proxy["Same-Origin API Proxy / Reverse Proxy\n(Routes /api/v1/* to Go Backend)"]
    end

    subgraph BackendTier["Go Backend Boundary"]
        ApiProc["Go HTTP API Process (cmd/api)\nChi v5 + Middleware + Domain Modules"]
        WorkerProc["Go Background Worker (cmd/worker)\nOutbox Poller + ClamAV Scanner + Expiry Sweeper"]
    end

    subgraph DataTier["Persistence & Infrastructure"]
        Postgres[("PostgreSQL 16\npmrg schema (app_runtime role)\nmigration role separated")]
        Storage[("Private Object Storage\nSupabase Storage Buckets")]
        AuthIdP["Supabase Auth\n(auth.users + MFA + JWKS)"]
        AV["ClamAV Container\n(Local / Private Network)"]
        SMTP["Mailpit (Local) / Provider (Prod)"]
    end

    Browser --> NextServer
    Browser --> Proxy
    Proxy --> ApiProc
    ApiProc --> Postgres
    ApiProc --> AuthIdP
    ApiProc --> Storage
    WorkerProc --> Postgres
    WorkerProc --> Storage
    WorkerProc --> AV
    WorkerProc --> SMTP
    WorkerProc --> AuthIdP
```

### Diagram 3: Go Modular Monolith Structure

```mermaid
flowchart TD
    CmdAPI["cmd/api/main.go\n(Chi Router, Middleware, Dependency Wiring)"]
    CmdWorker["cmd/worker/main.go\n(Outbox Dispatcher, Scan Worker, Cleanup Cron)"]

    subgraph Platform["internal/platform"]
        Cfg["config + logger (slog)"]
        DB["db (pgxpool + sqlc Queries)"]
        MW["middleware (JWT/JWKS, DB RBAC, MFA AAL2, CSRF, Idempotency, RateLimit)"]
        Outbox["outbox + audit"]
        Providers["provider interfaces\n(Payment, Email, Meeting, Storage, Scanner)"]
    end

    subgraph Domains["internal/modules"]
        MIdentity["identity\n(users, roles, user_emails, sessions, privacy)"]
        MProgramme["programme\n(cohorts, tracks, faqs, public catalog, leads)"]
        MScheduling["scheduling\n(days, slots, atomic bookings, meetings)"]
        MOnboarding["onboarding\n(profiles, stages, selection, email_jobs)"]
        MFinance["finance\n(snapshots, coupons, installments, webhooks, refunds, invoices, stipends)"]
        MInternship["internship\n(attendance, work_logs, rubrics, evaluations, appeals, milestones, credentials)"]
        MDocuments["documents\n(upload init, scan states, signed URLs, retention)"]
        MNotify["notifications\n(in-app inbox, delivery status)"]
    end

    CmdAPI --> Platform
    CmdAPI --> Domains
    CmdWorker --> Platform
    CmdWorker --> Domains
    Domains --> Platform
```

### Diagram 15: Local & Hosted Deployment Architecture

```mermaid
flowchart LR
    subgraph LocalDev["Local Development (Docker Compose)"]
        DevNext["Next.js Dev (:3000)"]
        DevGo["Go API + Worker (:8080)"]
        DevPG[("Docker PostgreSQL 16 (:5432)")]
        PgAdmin["pgAdmin (:5050)"]
        Mailpit["Mailpit (:1025 / :8025)"]
        DevClam["ClamAV (:3310)"]
        MockGW["Deterministic Mock Gateway & Meeting Provider"]
        DevSupa["Local Supabase CLI (Optional Auth/Storage E2E)"]

        DevNext --> DevGo
        DevGo --> DevPG
        PgAdmin --> DevPG
        DevGo --> Mailpit
        DevGo --> DevClam
        DevGo --> MockGW
        DevGo -. "When testing Supabase Auth/Storage" .-> DevSupa
    end

    subgraph Hosted["Hosted Environment (Staging / Production)"]
        CDN["CDN / Edge TLS"]
        ProdNext["Next.js Hosting"]
        ProdGo["Go Container (API + Worker)"]
        ProdSupaPG[("Supabase PostgreSQL\n(pmrg schema, PostgREST off)")]
        ProdSupaAuth["Supabase Auth (ES256 JWKS + TOTP MFA)"]
        ProdSupaStore["Supabase Private Buckets"]
        ProdGW["Approved Payment Gateway"]
        ProdSMTP["Transactional Email Provider"]

        CDN --> ProdNext
        CDN --> ProdGo
        ProdGo --> ProdSupaPG
        ProdGo --> ProdSupaAuth
        ProdGo --> ProdSupaStore
        ProdGo --> ProdGW
        ProdGo --> ProdSMTP
    end
```

---

## 5. Module Boundary Rules

1. **No Cross-Module Direct Table Writes:** Each module owns writes to its tables; cross-module side effects within one database transaction use explicit internal Go service calls passing the active `pgx.Tx` (and emitting `pmrg.outbox_events` inside that same `pgx.Tx`).
2. **No Business Logic in Next.js:** Next.js never connects directly to PostgreSQL, never holds `SUPABASE_SERVICE_ROLE_KEY`, never signs payment payloads, and never computes financial totals or permission checks authoritatively.
3. **Database Schema Isolation:** All application tables reside in schema `pmrg`, completely unexposed to Supabase PostgREST (`anon`/`authenticated` Data API).
4. **Least-Privilege Runtime Role:** Go runtime connects as `pmrg_app` (CRUD on `pmrg.*`, append-only `INSERT` on `pmrg.audit_logs`, zero DDL), whereas migrations run separately as `pmrg_migrator`.
