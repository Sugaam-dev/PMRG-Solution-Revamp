# AGENTS.md — PMRG Solution Platform Engineering Guide

This repository hosts the **PMRG Solution Platform**: the corporate website, 6-month internship portal, and admin panel.

## 1. Current Repository State (Phase 0.1 Baseline)

- **Frontend (`src/`):** Next.js 14.2.13 (App Router, React 18.3, TypeScript 5.6, Tailwind CSS 3.4, Framer Motion), maintained by a separate frontend team.
- **Backend (`backend/`):** Not yet initialized as of Phase 0.1 completion. Phases 0 and 0.1 produced architecture, contract, scope, and handover documentation in `docs/`.
- **Important Local Environment Notes:**
  - `node_modules` is currently not installed locally; frontend builds/lints are outside backend delivery scope.
  - Installed Go toolchain on host is `go1.25.0` (`windows/amd64`); Docker `29.2.1` and `golang-migrate` (`migrate`) are installed; `sqlc` and `supabase` CLI must be installed during Phase 1 setup.

## 2. Permanent Project Execution Rules

1. **This development assignment is backend-only.**
2. **Existing frontend source code (`src/`) is read-only unless explicitly authorized otherwise.**
3. **Frontend inspection is permitted for understanding requirements and integration contracts.**
4. **Newly discovered frontend defects must be documented (in `docs/FRONTEND_ISSUE_REGISTER.md`), not fixed.**
5. **Backend security must never depend on frontend validation.**
6. **Business rules must not be invented.**
7. **All database changes must use versioned migrations.**
8. **Hosted infrastructure must not be modified without authorization.**
9. **Tests must distinguish mocked, local integration, and hosted verification.**
10. **Every implementation phase must produce an evidence-backed completion report.**
11. **Deferred, blocked, and out-of-scope items must not be reported as passed.**
12. **Preserve unrelated existing changes in the working tree.**

## 3. Mandatory Architecture Rules (Phases 1–8)

- **Stack:** Preserve Next.js (`src/`) strictly as the presentation layer (maintained by a separate team). Implement ALL backend business logic, persistence, financial arithmetic, authorization, and integration orchestration in **Go** (`backend/`) as a **modular monolith** using:
  - Router: `github.com/go-chi/chi/v5`
  - PostgreSQL driver & queries: `github.com/jackc/pgx/v5` + `sqlc`
  - Migrations: `golang-migrate` (never run migrations against hosted production without explicit authorization)
  - API prefix: `/api/v1` documented via OpenAPI 3.1 (`backend/api/openapi.yaml`)
  - Identity & Storage: Supabase Auth (JWKS `ES256`/`RS256` validation + DB RBAC + `aal2` MFA for `mentor`/`hr`/`admin`) and Supabase Private Storage buckets
  - Local Dev & Tests: Docker PostgreSQL + pgAdmin + Mailpit + ClamAV + Testcontainers (`postgres:16-alpine`) + deterministic mock payment/meeting providers
  - **Prohibited Technologies:** Do NOT introduce Java, Spring Boot, Hibernate, Maven, Prisma, Next.js backend business logic, or unapproved Redis caches.
- **Database Isolation:** All application tables live in PostgreSQL schema `pmrg` (never `public`). Runtime services connect with least-privilege role `pmrg_app` (never `pmrg_migrator` or superuser). Keep `SUPABASE_SERVICE_ROLE_KEY` exclusively on the Go backend.
- **Monetary Precision:** Store and calculate ALL monetary values in **integer paise** (`int64` in Go, `BIGINT` in PostgreSQL, currency `INR`). Never use `float32`/`float64` for money.
- **Security Invariants:**
  - Never trust client roles, `localStorage`, frontend payment confirmations, or frontend evaluation totals.
  - Never serve or preview files where `upload_status != 'uploaded'` or `scan_status != 'clean'`.
  - Never commit secrets, keys, `.env` files, or allow tests to target production databases/services.

## 4. Canonical Architecture Documentation (`docs/`)

Before modifying or adding backend features, read the relevant reconciled specifications:

- [docs/BACKEND_SCOPE.md](docs/BACKEND_SCOPE.md) — Backend responsibility boundary, excluded frontend work, and shared deliverables.
- [docs/FRONTEND_ISSUE_REGISTER.md](docs/FRONTEND_ISSUE_REGISTER.md) — Preserved `FE-01..FE-18` issue register with ownership and status tracking.
- [docs/BRD.md](docs/BRD.md) — Business requirements, contradictions & unresolved stakeholder decisions (`BIZ-01..BIZ-14`).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Modular monolith layout, dependency compatibility & system/deployment diagrams.
- [docs/HLD.md](docs/HLD.md) & [docs/LLD.md](docs/LLD.md) — Cross-component sequence flows, provider interfaces, concurrency, outbox & rounding rules.
- [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) — Reconciled 42-table `pmrg` schema, constraints, indexes, roles & ERD.
- [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md) — Complete `/api/v1` endpoints, DTOs, preconditions & enum mappings.
- [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md) — Formal state transitions for onboarding, bookings, payments, refunds, files, evaluations & stipends.
- [docs/SECURITY.md](docs/SECURITY.md) — Threat model, Supabase Auth dual-email resolution, BFF cookies, CSRF/XSS & DPDP controls.
- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) — Backend-only Phase 1–8 roadmap & handover stream.
- [docs/TEST_STRATEGY.md](docs/TEST_STRATEGY.md) — Backend unit, Testcontainers, local provider, Supabase-specific & API E2E testing tiers.
- [docs/FRONTEND_INTEGRATION_GUIDE.md](docs/FRONTEND_INTEGRATION_GUIDE.md) & [docs/INTEGRATION_HANDOVER.md](docs/INTEGRATION_HANDOVER.md) — API consumption guide and cross-team integration handover tracker.
- [docs/DECISION_LOG.md](docs/DECISION_LOG.md) & [docs/RISK_REGISTER.md](docs/RISK_REGISTER.md) — ADRs and tracked project risks.

## 5. Verification & Reporting Discipline

- Never claim a lint, typecheck, build, migration, or test passed unless you actually executed it after your final edit and observed all assertions pass.
- Do not resolve open business decisions (`BIZ-01..BIZ-14`) silently; confirm stakeholder sign-off before implementing blocked rules.
## Agent Skill Usage Policy

The following skills are available when installed and supported by the current Codex environment.

### Ponytail
- Prefer the simplest correct implementation.
- Reuse existing components, services and utilities.
- Avoid unnecessary abstractions and dependencies.
- Never sacrifice security, validation, tests or maintainability for shorter code.
- Review significant changes for regressions and unnecessary complexity.

### UI UX Pro Max
- Use when planning user journeys, page layouts and design systems.
- Maintain consistent typography, spacing, colors and interaction patterns.
- Prioritize accessibility and responsive layouts.

### Frontend Design
- Use for frontend page and component implementation.
- Follow the established design system.
- Preserve existing business logic and API contracts.
- Avoid introducing unnecessary UI dependencies.

### Cloudflare Security Audit
- Use for dedicated security audits and targeted vulnerability investigations.
- Prioritize authorization, data isolation, secrets, API security and AI integration boundaries.
- Distinguish confirmed vulnerabilities from findings requiring validation.
- Produce actionable findings with evidence and remediation guidance.

### Execution Rules
1. Verify that a skill is available before invoking it.
2. Use only skills relevant to the current task.
3. Preserve the approved architecture and product scope.
4. Do not introduce functionality beyond the current phase.
5. Run relevant automated tests after changes.
6. Report implementation changes, test results, unresolved risks and limitations.
7. Do not claim security verification without supporting evidence.