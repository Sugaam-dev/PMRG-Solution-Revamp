# Backend Scope & Responsibility Boundary — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment  
**Status:** Active Engineering Boundary  
**Last Updated:** 2026-12-04  

---

## 1. Purpose

This document establishes the formal engineering boundary for the **Go Modular Monolith Backend** of the PMRG Solution Platform.
>
> **Sprint A2.1 Scope Update (2026-12-04):** The stakeholder explicitly authorized **internship-specific frontend integration and necessary frontend changes** from Sprint A2.1 onward (`src/app/internship/*`, `src/app/(auth)/*`, `src/app/(portal)/*`, `src/app/admin/*`, `src/components/internship/*`, `src/lib/api-client.ts`, `src/lib/auth-context.tsx`, `next.config.mjs`, and Playwright E2E tests). **The corporate website and unrelated marketing pages (`src/app/page.tsx`, `solutions/*`, `platforms/*`, `industries/*`, `company/*`, `contact/*`, shared branding/footer/header) remain strictly protected and read-only.**

---

## 2. Approved Backend Technology Stack

| Layer / Concern | Approved Technology |
| :--- | :--- |
| **Backend Runtime** | Go modular monolith (`backend/`) |
| **HTTP Router** | `github.com/go-chi/chi/v5` |
| **PostgreSQL Driver & Queries** | `github.com/jackc/pgx/v5` + `sqlc` |
| **Hosted Database** | Supabase PostgreSQL (schema `pmrg`, PostgREST Data API disabled/unexposed) |
| **Local Database & Tooling** | Docker PostgreSQL 16 + pgAdmin (plus Mailpit and ClamAV for local provider/security testing) |
| **Database Migrations** | `golang-migrate` (`pmrg_migrator` role; runtime uses `pmrg_app`) |
| **Authentication** | Supabase Auth (JWKS `ES256`/`RS256` validation, `aal2` MFA for `mentor`/`hr`/`admin`, backend-mediated dual-email login) |
| **File Management** | Supabase Private Storage buckets + ClamAV `INSTREAM` malware scanning |
| **API Specification** | OpenAPI 3.1 (`backend/api/openapi.yaml`) under `/api/v1` |
| **Frontend (Separate Team)** | Existing Next.js 14 App Router (`src/`), maintained outside backend delivery scope |

---

## 3. In-Scope Backend Responsibilities

The backend team is solely responsible for designing, implementing, testing, documenting, and preparing for deployment the following capabilities:

1. **Backend Architecture & Implementation**
   - Go modular monolith layout (`cmd/api`, `cmd/worker`, `internal/modules/*`, `internal/platform/*`).
   - Strict module boundaries and transactional outbox (`pmrg.outbox_events`).
2. **REST APIs & OpenAPI Contracts**
   - All `/api/v1/*` endpoints, DTOs, canonical enum mappings, pagination/filtering, and OpenAPI 3.1 contract (`backend/api/openapi.yaml`).
3. **Database Schema, Migrations & Persistence**
   - All 42 tables in PostgreSQL schema `pmrg`, versioned `golang-migrate` up/down migrations, `sqlc` queries, indexes, constraints, and least-privilege role separation (`pmrg_migrator` vs `pmrg_app`).
4. **Authentication & Authorization**
   - Supabase Auth JWKS verification (`ES256`/`RS256`), BFF `HttpOnly` cookie session issuance/refresh/logout, `tokens_valid_after` revocation, backend-mediated dual-email login (`pmrg.user_emails`), and mandatory `aal2` MFA enforcement for `mentor`, `hr`, and `admin`.
5. **Server-Side RBAC Enforcement**
   - Database-backed role checks (`student`, `mentor`, `hr`, `admin`), resource ownership/IDOR guards, and dossier field redaction (e.g., mentors cannot read student bank/payout details).
   - Backend security never relies on frontend validation, `localStorage`, or client-supplied roles.
6. **Business Logic & State Transitions**
   - Atomic interview slot booking/rescheduling/cancellation, onboarding state machine (`registered_unverified -> slot_booked -> selected -> paid_awaiting_email -> onboarded`), company email provisioning jobs, attendance/weekly work logs, versioned rubrics, Month-3 evaluations, appeals, and credential issuance.
7. **File Upload, Validation, Scanning & Storage Integration**
   - Two-phase signed upload initiation/completion against Supabase Private Storage, server-side MIME/size/magic-byte validation, ClamAV `INSTREAM` scanning, and short-lived signed download URLs gated on `upload_status = 'uploaded' AND scan_status = 'clean'`.
8. **Payment & Financial Processing**
   - Integer paise (`int64` / `BIGINT`, `INR`) pricing engine, immutable `pricing_snapshots`, coupon validation and atomic `max_redemptions`, `PaymentGateway` interface + deterministic `mock` gateway, HMAC-verified webhooks, `webhook_events` deduplication, bounded refunds, sequential FY `invoice_sequences`, and per-student `stipend_payouts`.
9. **Background Workers & Notifications**
   - Transactional outbox dispatcher (`FOR UPDATE SKIP LOCKED`), SMTP/email delivery (`Mailpit` locally), ClamAV scan worker, and async job retries.
10. **Audit Logging**
    - Append-only `pmrg.audit_logs` and `pmrg.consent_records` (`INSERT` only for `pmrg_app`; `UPDATE`/`DELETE` revoked).
11. **Backend Security**
    - CSRF double-submit + Origin/Referer checks, rate limiting, account enumeration parity, AES-GCM encryption for payout bank fields, webhook replay protection, and DPDP data access/erasure backend workflows.
12. **Unit, Integration, Concurrency & API End-to-End Testing**
    - Go unit tests (`-race`), Testcontainers PostgreSQL integration tests, migration verification, concurrency/race tests, RBAC/IDOR matrix tests, file/ClamAV security tests, and OpenAPI contract verification.
13. **Backend Deployment Readiness**
    - Production/staging configuration hardening, health/readiness probes, observability (`slog`), security verification, migration rehearsal, and runbooks.
14. **Frontend Integration Documentation & Handover**
    - Maintaining `docs/FRONTEND_INTEGRATION_GUIDE.md`, `docs/INTEGRATION_HANDOVER.md`, `docs/FRONTEND_ISSUE_REGISTER.md`, and OpenAPI specs so the frontend team can integrate cleanly.

---

## 4. Excluded Responsibilities (Out of Backend Scope)

The following activities are **explicitly excluded** from backend developer scope and belong to the separate frontend/design/marketing teams:

1. **Frontend Component Implementation** — Creating, modifying, or refactoring React/Next.js components in `src/`.
2. **UI/UX Design** — Visual layouts, Tailwind styling, Framer Motion animations, responsive design, or accessibility markup.
3. **Frontend Routing & Navigation Fixes** — Fixing broken Next.js App Router links, `NavSearch.tsx`, `MobileNav.tsx`, `sitemap.ts`, `robots.ts`, or `thank-you/page.tsx`.
4. **Frontend State Management Implementation** — Replacing `src/lib/auth-context.tsx`, `localStorage`, or React `useState` with React Query/fetch hooks in `src/`.
5. **Frontend API Consumption Implementation** — Writing frontend `fetch` clients, form bindings, or modal integrations inside `src/`.
6. **Corporate Website Visual Improvements** — Dead component cleanup, image/video asset optimization (`public/team/*`, `Employees/`, `intro.mp4`).
7. **SEO & Static Content Changes** — Updating marketing copy, FAQ text, careers listings, or `/privacy-policy` legal copy in `src/`.
8. **Frontend Deployment** — Building, hosting, or deploying the Next.js application (including running frontend browser E2E suites as a backend delivery gate).

---

## 5. Shared Responsibilities & Backend Deliverables

Where a platform requirement spans both backend and frontend, ownership is split cleanly at the `/api/v1` contract boundary:

| Shared Area | Backend Deliverables (In Scope) | Frontend Deliverables (Separate Team) |
| :--- | :--- | :--- |
| **Authentication & BFF Sessions** | `POST /api/v1/auth/register`, `login`, `logout`, `refresh`, `verify-email`, `forgot-password`, `reset-password`, `GET /auth/me`; `HttpOnly` cookies + `pmrg_csrf` cookie + `X-CSRF-Token` validation. | Remove `localStorage` auth/roles (`FE-18`), build login/register/verify/reset forms calling `/api/v1/auth/*`, attach `credentials: 'include'` and `X-CSRF-Token` header on mutations. |
| **Public Programme & Corporate Forms** | `GET /api/v1/public/programme`, `GET /api/v1/public/slots`, `POST /api/v1/public/contact`, `POST /api/v1/public/newsletter` with server validation & consent logging. | Render dynamic cohort/track/slot data (`FE-06`, `FE-08`, `FE-09`), wire `ContactForm.tsx` (`FE-12`) and `Footer.tsx` (`FE-13`) to backend endpoints, remove hardcoded Web3Forms key. |
| **File Upload & Document Preview** | `POST /api/v1/files/upload-init`, `POST /api/v1/files/{id}/complete`, `GET /api/v1/files/{id}/download-url`, ClamAV scan gate. | Replace Base64 `localStorage` upload (`FE-11`) with 2-phase signed `PUT` upload flow; replace `data:` `<iframe>` preview with signed download URL. |
| **Payments, Coupons & Refunds** | `POST /api/v1/payments/quote`, `POST /api/v1/payments/checkout`, `POST /api/v1/webhooks/payments/{provider}`, `GET /api/v1/student/payments`, `POST /api/v1/admin/refunds`. | Remove simulated `PaymentCheckoutModal` (`FE-07`, `FE-10`), display server-computed paise/INR DTOs & installment `due_label`, launch real gateway checkout. |
| **Portal & Admin Workflows** | All `/api/v1/student/*`, `/api/v1/staff/*`, and `/api/v1/admin/*` endpoints with server-authoritative state machines and RBAC. | Remove `"Simulate Selection"` & student milestone self-toggle (`FE-18`); replace ephemeral `sampleList` (`FE-05`) and `stipendPaidMap` (`FE-04`) with API calls. |
| **DPDP Compliance** | `pmrg.consent_records` & `pmrg.privacy_requests` APIs (`POST /api/v1/privacy/requests`, admin review endpoints). | Publish Grievance Officer details (`FE-14` / `BIZ-13`) on `/privacy-policy` and wire privacy request UI. |
| **API Contract & Integration Handover** | Versioned `backend/api/openapi.yaml`, `docs/API_CONTRACTS.md`, `docs/FRONTEND_INTEGRATION_GUIDE.md`, `docs/INTEGRATION_HANDOVER.md`. | Consume documented DTOs, snake_case-to-UI formatting, and error codes (`code`, `message`, `details`, `request_id`). |
