# PMRG Internship — Sprint A2.1 Completion Report

**Sprint:** A2.1 — Frontend Integration and Browser E2E Verification  
**Date:** 2026-12-04  
**Verdict:** **SPRINT A2.1 COMPLETE WITH EXPLICIT LIMITATIONS** *(Hosted Supabase Auth/Storage/ClamAV verification, `BIZ-01..BIZ-14` unresolved portions, and future-stage Sprints A3–A4/Deferred workflows remain external/deferred.)*

---

## 1. Executive Summary

Sprint A2.1 integrated the completed **Sprint A0, A1, and A2** Go backend APIs into the existing Next.js 14 internship portal (`src/`), replacing `localStorage` authentication, demo login bypasses, hardcoded candidate lists, and Base64 resume storage with authoritative `HttpOnly` cookie sessions, CSRF protection, `aal2` MFA, and real PostgreSQL persistence. End-to-end Playwright browser tests ran against the production Next.js build (`next build` + `next start`) and live Go `cmd/api` + Docker PostgreSQL (`pmrg_dev`), passing **2/2** test suites (corporate preservation + full candidate/admin/HR/security E2E).

---

## 2. Revised Scope

Recorded in [BACKEND_SCOPE.md](BACKEND_SCOPE.md) and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md):
- **Authorized:** Internship-specific frontend routes (`/internship`, `/(auth)/*`, `/(portal)/*`, `/admin/*`), `src/components/internship/*`, `src/lib/api-client.ts`, `src/lib/auth-context.tsx`, `next.config.mjs`, `.env.local.example`, and Playwright E2E tests (`playwright.config.ts`, `tests/e2e/internship.spec.ts`).
- **Protected (Unchanged):** Corporate homepage, `/solutions/*`, `/platforms/*`, `/industries/*`, `/company/*`, `/contact` (`ContactForm.tsx`), shared header/footer/branding, and global CSS.

---

## 3. Existing Frontend Route Inventory & Integration Matrix

| Frontend Route | Backend Endpoint(s) | Auth | Role | MFA | CSRF | Integration Status | Browser Verified | Limitations |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `/internship` | `GET /api/v1/public/programme` | Public | Any | No | No | `INTEGRATED` | Yes | Static overview sections retain illustrative copy until Sprint A4 fee sign-off (`BIZ-05`) |
| `/register` | `POST /api/v1/auth/register` | Public | `student` | No | No | `INTEGRATED` | Yes | Local simulated OTP verification follows registration |
| `/verify-email` | `POST /api/v1/auth/verify-email`, `/resend-verification` | Public | Any | No | No | `INTEGRATED` | Yes | Uses `LocalTestProvider` (`valid-otp`) locally |
| `/login` | `POST /api/v1/auth/login`, `/mfa/enroll`, `/mfa/verify`, `GET /api/v1/auth/me` | Public/Session | Any | `aal2` for `admin\|hr` | Yes (MFA) | `INTEGRATED` | Yes | Uses `LocalTestProvider` MFA (`123456`) locally |
| `/forgot-password` | `POST /api/v1/auth/forgot-password` | Public | Any | No | No | `INTEGRATED` | Build/Typecheck | Email delivery via Mailpit/Supabase pending hosted config |
| `/profile` | `GET/PUT /api/v1/student/profile`, `POST /api/v1/files/upload-init`, `PUT /api/v1/files/local-upload/{id}`, `POST /api/v1/files/{id}/complete`, `GET /api/v1/files/{id}/metadata`, `GET /api/v1/files/{id}/download-url` | Cookie | `student` | No | Yes | `INTEGRATED` | Yes | `LocalStorageProvider` + `LocalTestScanner` locally |
| `/dashboard` | `GET /api/v1/student/registration`, `GET /api/v1/public/programme`, `POST/PATCH /api/v1/student/applications*`, `POST /api/v1/student/applications/{id}/submit` | Cookie | `student` | No | Yes | `INTEGRATED` | Yes | Interview/selection/payment/onboarding marked unavailable (Sprints A3–A4/Deferred) |
| `/payments`, `/performance` | None (Sprint A4 / Deferred) | Cookie | `student` | No | — | `GATED_UNAVAILABLE` | Route/Build | Mock checkout/scorecard removed; awaiting Sprints A4 & Phase 6 |
| `/admin` | `GET /api/v1/admin/students`, `/stats`, `/students/{id}`, `/candidates/{userId}`, `GET /api/v1/files/{id}/metadata`, `/download-url` | Cookie | `admin`, `hr` | **`aal2`** | No (`GET`) | `INTEGRATED` | Yes | Review mutations & CSV export pending stakeholder approval |
| `/admin/settings` | `GET/POST/PATCH /api/v1/admin/programmes*`, `/cohorts*`, `/tracks*` | Cookie | `admin` only | **`aal2`** | Yes | `INTEGRATED` | `hr` 403 verified | Fee/rubric config deferred (`BIZ-05`/Phase 6) |
| `/admin/slots` | None (Sprint A3) | Cookie | `admin`, `hr` | **`aal2`** | — | `GATED_UNAVAILABLE` | Route/Build | Awaiting Sprint A3 (`BIZ-04`, `BIZ-09`) |

---

## 4. Frontend Integration Architecture & 5. API Client and Auth Approach

- **Same-Origin Next.js Rewrite (`next.config.mjs`):** Forwards `/api/v1/:path*` to server-only `BACKEND_API_ORIGIN` (default `http://127.0.0.1:8080`). No `NEXT_PUBLIC_*` secrets are exposed.
- **API Client (`src/lib/api-client.ts`):** Single `apiFetch<T>()` wrapper with `credentials: "same-origin"`, `cache: "no-store"`, automatic `X-CSRF-Token` from `pmrg_csrf` cookie on mutating methods, `AbortController` support, and standardized `ApiError` parsing.
- **AuthProvider (`src/lib/auth-context.tsx`):** Hydrates exclusively from `GET /api/v1/auth/me` (`HttpOnly` `pmrg_access`/`pmrg_refresh` cookies). Zero `localStorage` tokens, passwords, MFA secrets, or business records. `logout()` calls `POST /api/v1/auth/logout` and clears React state.

---

## 6. Implemented Candidate Workflows

- Live programme/cohort/track discovery on `/internship` with loading, empty, error, and registration-closed states.
- Candidate registration on `/register` with 18+ DOB feedback, consent checkboxes (`accepted_terms`, `accepted_privacy`), duplicate-submit guard, and redirect to `/verify-email`.
- Email verification (`/verify-email`) + resend, sign-in (`/login`), and protected `/profile` & `/dashboard`.
- Draft application creation, track-limit (`max_tracks_selectable`) enforcement, submission, and refresh persistence.

---

## 7. Implemented Admin & 8. Programme Management Workflows

- `AdminLayout` enforces `admin|hr` + `aal2` MFA, hiding `/admin/settings` from `hr` users.
- `/admin` displays live `/admin/students/stats` KPIs, search, programme/cohort/track/application-status/document-status filters, sorting, pagination, pre-application candidates (`enrollment_id: null`), read-only detail inspection, and document metadata/download.
- `/admin/settings` (`admin` only) manages programmes (`max_tracks_selectable`), cohorts (`registration_open`), and tracks.

---

## 9. Document Upload & Download Integration

- `/profile` executes `POST /files/upload-init` -> `PUT /files/local-upload/{fileId}` -> `POST /files/{fileId}/complete` -> `GET /files/{fileId}/metadata`.
- Valid PDFs show `Scan: Clean`; EICAR test files show `Quarantined (Infected)` and are blocked from submission and admin download (`403 FILE_INFECTED`).

---

## 10. Removed Mock Business Data & 11. Remaining Future-Stage Functionality

- **Removed:** `localStorage` auth (`pmrg_intern_portal_v2`, `pmrg_user_role_v1`, `pmrg_booked_slots_v1`, `pmrg_admin_config_v1`), `DEMO_PROFILE`, Demo Intern/Admin login buttons, `"Simulate Selection"`, clickable milestone toggles, `INITIAL_SAMPLE_STUDENTS`, and Base64 `resumeDataUrl`.
- **Remaining Future-Stage:** `/admin/slots` (Sprint A3), `/payments` (Sprint A4, pending `BIZ-05`), `/performance` (Post-Admission Phase 6), and `SlotPicker3D.tsx` static preview component (unused until Sprint A3).

---

## 12. Backend Compatibility Fixes

- **None required.** All Sprint A0–A2 Go endpoints worked directly with the Next.js same-origin rewrite, `HttpOnly` cookies, and `pmrg_csrf` (`Path=/`) double-submit CSRF protection.

---

## 13. Browser E2E Test Results & Screenshots

Executed via `npx.cmd playwright test` against `next build` + `next start` (`127.0.0.1:3000`) and `go run ./cmd/api` (`127.0.0.1:18083`) + Docker PostgreSQL (`pmrg_dev`):
- **2/2 Playwright tests passed (15.0s):**
  1. `corporate website pages render cleanly without auth gating` (1.9s): Verified `/`, `/solutions`, `/platforms`, `/industries`, `/company/about`, `/contact` (`200 OK`, no auth prompts).
  2. `full candidate registration, verification, profile, document scan, application submit, and admin verification` (10.6s): Verified `/internship` live programme, `/register` underage rejection & eligible signup, `/verify-email`, `/login`, `/dashboard` candidate denial on `/admin`, `/profile` EICAR quarantine & clean PDF upload, draft creation, `max_tracks_selectable=2` enforcement, application submission & reload persistence, logout & unauthenticated `/dashboard` block, admin login + `aal2` MFA, `/admin` stats/search/detail/metadata/quarantined-download-403/pre-application candidate/empty-search/mobile-390px-viewport, admin logout, and HR `aal2` access to `/admin` + denial on `/admin/settings`.

Screenshots captured in artifact directory:
- [e2e_internship_live.png](file:///C:/Users/hp/.gemini/antigravity/brain/9647937f-1896-445d-a1da-1b3672ffeab2/e2e_internship_live.png)
- [e2e_candidate_dashboard.png](file:///C:/Users/hp/.gemini/antigravity/brain/9647937f-1896-445d-a1da-1b3672ffeab2/e2e_candidate_dashboard.png)
- [e2e_admin_detail.png](file:///C:/Users/hp/.gemini/antigravity/brain/9647937f-1896-445d-a1da-1b3672ffeab2/e2e_admin_detail.png)

---

## 14. Exact Frontend & Backend Test Results

### Frontend
- `npx.cmd tsc --noEmit`: Pass (0 errors)
- `npm.cmd run lint`: Pass (`No ESLint warnings or errors`)
- `npm.cmd run build`: Pass (46/46 static pages compiled)
- `npx.cmd playwright test`: **2/2** tests passed (15.0s)
- `npm.cmd audit --omit=dev`: 4 pre-existing vulnerabilities (`3 high, 1 critical` in Next.js 14.2.13 / transitive deps; untouched per Next.js major-version lock)

### Backend
- `go test -v -count=1 ./...`: **29/29** top-level unit tests passed
- `go test -v -tags=integration -count=1 ./tests/integration/...`: **5/5** PostgreSQL Testcontainers integration tests passed
- **Linux Docker Race Detection (`golang:1.26-bookworm`, `CGO_ENABLED=1`):** `go test -race -count=1` **PASSED** across all 6 Go packages (`admission`, `documents`, `identity`, `identity/auth`, `platform/config`, `platform/httpserver`)

---

## 15. Database Verification Evidence (`pmrg_dev`)

Verified via `psql -U pmrg_app -d pmrg_dev`:
- `pmrg.app_users`, `pmrg.student_profiles`, `pmrg.enrollments`: Browser-registered candidates (`e2e.cand.*`) persisted with `status = 'active'`, `intern_code = 'PMRG-2026-*'`, `application_status = 'submitted'`, `submitted_at IS NOT NULL`.
- `pmrg.consent_records`: 18 consent rows persisted for `e2e.cand.*`.
- `pmrg.cohorts`: `SUM(reserved_seats) = 0`, `SUM(confirmed_seats) = 0`.
- `pmrg.audit_logs`: Persisted `EMAIL_VERIFIED`, `PROFILE_UPSERTED`, `FILE_UPLOAD_COMPLETED`, `APPLICATION_CREATED`, `APPLICATION_SUBMITTED`, `ADMIN_REGISTRATION_VIEWED`, `FILE_METADATA_VIEWED`, `FILE_DOWNLOAD_SIGNED`.

---

## 16. Security & 17. Race Detection Results

- **Gitleaks (`zricethezav/gitleaks:latest`):** `0 leaks found` across `backend/`, `src/lib/`, `tests/`, `src/app/admin/`, `src/app/internship/`, `src/components/internship/`.
- **Pre-existing Finding Preserved:** `src/app/contact/ContactForm.tsx:16` (`generic-api-key`, `WEB3FORMS_ACCESS_KEY`; value not printed; untouched).
- **Linux `-race`:** Passed in `golang:1.26-bookworm` (`CGO_ENABLED=1`) across all 6 tested Go packages.

---

## 18. Corporate Website Regression Verification

- `git status --short` on `src/app/page.tsx`, `src/app/solutions`, `src/app/platforms`, `src/app/industries`, `src/app/company`, `src/app/contact`, `src/components/home`, `src/components/layout` returned zero changes.
- Playwright verified `/`, `/solutions`, `/platforms`, `/industries`, `/company/about`, and `/contact` return `200 OK` without auth prompts.

---

## 19. Changed File Inventory

- **Frontend / Config / Tests:** `next.config.mjs`, `.env.local.example`, `package.json`, `package-lock.json`, `playwright.config.ts`, `tests/e2e/internship.spec.ts`, `src/lib/api-client.ts`, `src/lib/auth-context.tsx`, `src/app/internship/page.tsx`, `src/components/internship/{LiveProgrammeSection.tsx,InternshipClientSections.tsx,SlotPicker3D.tsx}`, `src/app/(auth)/{register,verify-email,login,forgot-password}/page.tsx`, `src/app/(portal)/{layout.tsx,profile/page.tsx,dashboard/page.tsx,payments/page.tsx,performance/page.tsx}`, `src/app/admin/{layout.tsx,page.tsx,settings/page.tsx,slots/page.tsx}`
- **Docs:** `docs/BACKEND_SCOPE.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/FRONTEND_ISSUE_REGISTER.md`, `docs/SPRINT_A2_1_COMPLETION_REPORT.md`

---

## 20. Remaining Frontend Defects & 21. Hosted Supabase Limitations

- `FE-01`, `FE-02`, `FE-04`, `FE-07`, `FE-09`, `FE-10`, `FE-12..FE-17` remain open/deferred per scope.
- Hosted Supabase Auth, TOTP MFA, Private Storage, and ClamAV remain pending credentials ([SUPABASE_INTEGRATION_CHECKLIST.md](SUPABASE_INTEGRATION_CHECKLIST.md)).

---

## 22. Local Startup & Demonstration Commands (PowerShell)

```powershell
# 1. Start Docker PostgreSQL & apply migrations
docker compose -f backend/docker-compose.yml up -d
powershell -ExecutionPolicy Bypass -File backend/scripts/migrate.ps1 up

# 2. Terminal 1 — Start Go API (with synthetic local dev accounts)
Set-Location backend
$env:APP_ENV = 'local'
$env:HTTP_HOST = '127.0.0.1'
$env:HTTP_PORT = '8080'
$env:DATABASE_URL = 'postgres://pmrg_app:pmrg_local_app_pw@127.0.0.1:5433/pmrg_dev?sslmode=disable'
$env:AUTH_PROVIDER = 'local_test'
$env:LOCAL_DEV_SEED_USERS = 'true'
$env:STORAGE_PROVIDER = 'local'
$env:FILE_SCANNER = 'local_test'
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:3000,http://127.0.0.1:3000'
go run ./cmd/api

# 3. Terminal 2 — Start Next.js Frontend
$env:BACKEND_API_ORIGIN = 'http://127.0.0.1:8080'
npm.cmd run dev -- -H 127.0.0.1 -p 3000

# 4. Access Portals (Synthetic Local Accounts)
# Candidate Portal: http://127.0.0.1:3000/internship (or /register -> OTP: valid-otp)
# Admin Portal:     http://127.0.0.1:3000/login (seeded admin.local@pmrg.test / LocalDevAdmin!2026, MFA code: 123456)
# Playwright E2E:   npx.cmd playwright test
```

---

## 23. Sprint A3 Readiness

Candidate registration, profile/resume handling, application submission, and admin registration management are integrated end-to-end and verified in browser + PostgreSQL. Ready for **Sprint A3 (Interview Scheduling & Selection)** pending `BIZ-04` and `BIZ-09` sign-off.
