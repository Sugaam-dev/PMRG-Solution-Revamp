# Cross-Team Integration Handover Tracker — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment (Initial Handover Baseline)  
**Backend Team:** Go Modular Monolith (`backend/`)  
**Frontend Team:** Next.js 14 Presentation Layer (`src/`)  
**Last Updated:** 2026-12-04  

---

## 1. Purpose

This document tracks the formal handover of backend APIs, OpenAPI contracts, and integration dependencies from the backend team to the separate frontend team. No backend endpoint may be marked `HANDED_OVER` or `INTEGRATION_VERIFIED` without supporting test and OpenAPI validation evidence.

---

## 2. API Base URL, Auth & Contract Summary

- **API Prefix:** `/api/v1` (OpenAPI 3.1 spec at `backend/api/openapi.yaml`, planned Phase 1 / verified Phase 7).
- **Session Mechanism:** BFF `HttpOnly` cookies (`pmrg_access`, `pmrg_refresh`) + `pmrg_csrf` / `X-CSRF-Token` double-submit CSRF protection.
- **Authorization:** Server-authoritative DB RBAC (`student`, `mentor`, `hr`, `admin`) + mandatory `aal2` MFA for `mentor`, `hr`, and `admin`.
- **Formats:** `snake_case` JSON fields/enums, integer paise (`_paise`, `INR`), standard pagination (`?page=&page_size=`), and standard error envelope (`{ error: { code, message, details, request_id } }`).
- **Detailed Guide:** See [docs/FRONTEND_INTEGRATION_GUIDE.md](FRONTEND_INTEGRATION_GUIDE.md) and [docs/API_CONTRACTS.md](API_CONTRACTS.md).

---

## 3. Phase-by-Phase Handover Status

| Backend Phase | Capability Group | Planned Endpoints | Backend Status | OpenAPI Verified | Handover Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Phase 1 / 1.1** | Foundation, Probes & Security Remediation | `GET /health`, `GET /ready`, `GET /api/v1/health`, `GET /api/v1/ready` | `IMPLEMENTED_LOCAL` | `YES` (`redocly/cli`) | `HANDED_OVER_LOCAL` |
| **Phase 2** | Identity, Auth, MFA & DPDP | `/api/v1/auth/*`, `/api/v1/privacy/*`, `/api/v1/admin/users/*` | `IMPLEMENTED_LOCAL` | `YES` (`redocly/cli`) | `HANDED_OVER_LOCAL_PENDING_SUPABASE` |
| **Phase 3** | Public, Scheduling & Files | `/public/*`, `/files/*`, `/student/slots/*`, `/admin/slots/*` | `NOT_STARTED` | `NO` | `NOT_READY` |
| **Phase 4** | Enrollment & Onboarding | `/admin/students/*`, `/student/dashboard`, `/student/profile` | `NOT_STARTED` | `NO` | `NOT_READY` |
| **Phase 5** | Finance, Payments & Refunds | `/payments/*`, `/webhooks/payments/*`, `/admin/refunds`, `/admin/coupons` | `NOT_STARTED` | `NO` | `NOT_READY` |
| **Phase 6** | Internship, Evaluations & Stipends | `/staff/*`, `/student/work-logs`, `/student/appeals`, `/admin/stipends`, `/admin/credentials` | `NOT_STARTED` | `NO` | `NOT_READY` |
| **Phase 7** | Contract Verification & Readiness | All `/api/v1/*` endpoints | `NOT_STARTED` | `NO` | `NOT_READY` |

---

## 4. Frontend Dependency & Mock Replacement Checklist

*(Cross-referenced to [docs/FRONTEND_ISSUE_REGISTER.md](FRONTEND_ISSUE_REGISTER.md))*

| Dependency | Related Issues | Blocking Backend Phase | Frontend Action Required Upon Handover |
| :--- | :--- | :--- | :--- |
| Remove `localStorage` auth, demo logins & `"Simulate Selection"` / milestone toggles | `FE-18`, `SEC-01`, `SEC-02`, `SEC-04`, `SEC-07` | Phase 2, Phase 4, Phase 6 | Replace `auth-context.tsx` with `GET /auth/me` + cookie BFF; remove simulation buttons. |
| Replace simulated checkout & hardcoded fees/cutoffs | `FE-07`, `FE-10`, `SEC-03` | Phase 5, Phase 6 | Integrate `/payments/quote`, `/payments/checkout`, and server `due_label` / rubric cutoffs. |
| Replace ephemeral admin student list & shared `stipendPaidMap` | `FE-03`, `FE-04`, `FE-05` | Phase 4, Phase 6 | Integrate `/admin/students` CRUD/filtering and per-student `/admin/stipends`. |
| Replace hardcoded cohort/tracks/slot durations | `FE-06`, `FE-08`, `FE-09` | Phase 3 | Consume `/public/programme` and `/public/slots` DTOs. |
| Replace Base64 `localStorage` resume upload & `<iframe>` preview | `FE-11`, `SEC-06` | Phase 3 | Implement 2-phase `/files/upload-init` -> `PUT` -> `/complete` -> `/download-url`. |
| Replace Web3Forms & stubbed newsletter | `FE-12`, `FE-13`, `SEC-05` | Phase 3 | Wire `ContactForm.tsx` to `POST /public/contact` and `Footer.tsx` to `POST /public/newsletter`. |
| Publish DPDP Grievance Officer & privacy request flow | `FE-14`, `SEC-08` | Phase 2 + `BIZ-13` | Update `/privacy-policy` & `/terms` once `BIZ-13` is signed off; wire `/privacy/requests`. |

---

## 5. Known Limitations & Unverified Full-System Workflows

1. **Admission Endpoints Not Yet Implemented:** As of Sprint A0, 19 identity/health/privacy paths are implemented locally (`Phase 1–2`); all admission domain endpoints (`Sprints A1–A5`) and post-admission endpoints (`Deferred`) remain unimplemented.
2. **Zero Frontend-to-Backend Integration:** All `src/` routes remain client-side (`localStorage`, `useState`, hardcoded constants).
3. **Unresolved Business Decisions:** `BIZ-01..BIZ-14` remain open (with `BIZ-04` and `BIZ-09` partially resolved in Sprint A0) and block specific backend rules in `Sprints A1–A4` and deferred phases.
4. **Unverified Full-System Browser Flows:** Full-system browser E2E flows (Next.js UI -> Go API -> PostgreSQL/Supabase) remain unverified and out of backend implementation scope until the separate frontend team integrates against handed-over APIs.

---

## 6. Sprint A0 Frontend Handover Matrix (Admission Milestone)

| Existing Route | Required Candidate / Admin Functionality | Existing Data Source | Existing Go Endpoint | Planned Go Endpoint / Contract Requirement | Admission Sprint | Integration Responsibility | Outstanding Frontend Defect / Missing UI |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/internship` | Programme overview, active cohort, tracks, FAQs | Hardcoded `TECHNICAL_TRACKS`, `PROGRAMME_METRICS` (`src/lib/internship-data.ts`) | `GET /api/v1/public/programme` (**IMPLEMENTED Sprint A1**) | Same (`GET /api/v1/public/programme`, no auth, returns active programmes, open cohorts, active tracks, `max_tracks_selectable`, FAQs, `registration_requirements`) | **Sprint A1 (Ready Local)** | `FRONTEND` (Fetch `/api/v1/public/programme` instead of hardcoded constants) | `FE-06`, `FE-08` |
| `/register` | 3-step candidate registration, track selection, resume upload, application draft & submit | `localStorage` (`auth-context.tsx`), Base64 resume | `POST /api/v1/auth/register`, `POST /api/v1/files/upload-init`, `POST /api/v1/files/{fileId}/complete`, `POST /api/v1/student/applications`, `POST /api/v1/student/applications/{id}/submit` (**IMPLEMENTED Sprint A1**) | `GET /api/v1/public/slots` (Sprint A3) | **Sprint A1 (Ready Local) / A3 (Slots)** | `FRONTEND` (Wire registration, 18+ `date_of_birth`, 2-phase file upload, application create/submit) | `FE-06`, `FE-08`, `FE-09`, `FE-11`, `FE-18` |
| `/login` | Candidate & Admin dual-email login, `HttpOnly` cookie session, CSRF bootstrap | `localStorage` (`DEMO_PROFILE`, `pmrg_user_role_v1`) | `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/mfa/enroll`, `POST /api/v1/auth/mfa/verify` | Same (already implemented locally; hosted Supabase pending) | **Sprint A0 (Ready Local)** | `FRONTEND` (Replace `localStorage` & demo buttons with BFF cookies + MFA UI) | `FE-18` (Demo login bypasses, client-side role trust); missing `aal2` MFA prompt UI for admin/staff |
| `/verify-email` | Email verification OTP/token confirmation & resend | Local `useState` + `setTimeout` | `POST /api/v1/auth/verify-email`, `POST /api/v1/auth/resend-verification` | Same (already implemented locally) | **Sprint A0 (Ready Local)** | `FRONTEND` (Wire form to Go API) | Visual mock only (`setTimeout` redirect) |
| `/forgot-password` | Password recovery request & reset | Local `useState` | `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password` | Same (already implemented locally) | **Sprint A0 (Ready Local)** | `FRONTEND` (Wire form to Go API) | Visual mock only (`setSent(true)`) |
| `/dashboard` | Candidate admission status, own registration details, interview schedule & meeting link, payment eligibility | `localStorage` (`auth-context.tsx`) | `GET /api/v1/student/registration`, `GET/POST/PATCH /api/v1/student/applications*` (**IMPLEMENTED Sprint A1**) | `GET /api/v1/student/dashboard`, `POST /api/v1/student/slots/book`, `/reschedule`, `/cancel` (Sprint A3/A5) | **Sprint A1 (Ready Local) / A3 / A5** | `FRONTEND` (Wire registration & application status; remove `"Simulate Selection"`) | `FE-18` (`"Simulate Selection"` button, clickable milestone toggles); missing live interview/meeting link & post-selection payment gate UI |
| `/profile` | Candidate profile & resume management | `localStorage` (`auth-context.tsx`) | `GET/PUT/PATCH /api/v1/student/profile`, `GET /api/v1/files/{fileId}/download-url`, `GET/POST /api/v1/privacy/consents`, `GET/POST /api/v1/privacy/requests` (**IMPLEMENTED Sprint A1**) | Same | **Sprint A1 (Ready Local)** | `FRONTEND` (Wire profile CRUD & signed file download) | `FE-11` (resume sync/drop), `FE-14` (DPDP privacy links) |
| `/payments` | Post-selection payment checkout, Cashfree order, payment history & receipts | `localStorage` + simulated `PaymentCheckoutModal` | None | `POST /api/v1/student/payments/quote`, `POST /api/v1/student/payments/checkout`, `GET /api/v1/student/payments`, `GET /api/v1/student/payments/invoices/{id}` | **Sprint A4** *(Blocked by `BIZ-05`)* | `SHARED` | `FE-07` (hardcoded fees), `FE-10` (hardcoded `"Due Now (Month 2)"`), `FE-18` (client-trusted checkout modal); missing Cashfree SDK/redirect integration |
| `/performance` | Month-3 evaluation scorecard, work logs, appeals | `localStorage` (`DEMO_PROFILE`) | None | `/api/v1/student/performance`, `/work-logs`, `/appeals` | **Deferred (Post-Admission)** | `SHARED` | Out of Admission Milestone scope; `FE-07` (hardcoded cutoff) |
| `/admin` | Admin registration listing/search/filter/stats, candidate details, interview decision, payment management | In-memory `INITIAL_SAMPLE_STUDENTS` (`useState`) | `GET /api/v1/admin/students` (search/filter/sort/pagination), `GET /api/v1/admin/students/stats`, `GET /api/v1/admin/students/{enrollmentId}`, `GET /api/v1/admin/candidates/{userId}`, `GET /api/v1/files/{fileId}/metadata`, `GET /api/v1/files/{fileId}/download-url` (**IMPLEMENTED Sprint A2**), `POST/DELETE /api/v1/admin/users/{id}/roles*`, `PATCH /api/v1/admin/users/{id}/status` | `POST /api/v1/admin/bookings/{id}/decision`, `/meeting-link` (Sprint A3); review notes/corrections & CSV export (Pending Approval) | **Sprint A2 (Ready Local) / A3 / A4** | `SHARED` | `FE-03`, `FE-04` (shared `stipendPaidMap`), `FE-05` (ephemeral `sampleList`), `FE-18`; missing `aal2` MFA gate UI, dashboard stats cards, pre-application candidate view, document metadata/download wiring |
| `/admin/slots` | Admin interview day/slot CRUD, slot capacity, admin slot assignment & manual meeting link | `localStorage` (`ADMIN_CONFIG_KEY`) | None | `GET/POST/DELETE /api/v1/admin/cohorts/{id}/days*`, `POST/PATCH/DELETE /api/v1/admin/slots*`, `POST /api/v1/admin/bookings/assign`, `POST /api/v1/admin/bookings/{id}/reschedule` | **Sprint A3** | `SHARED` | `FE-09` (slot duration labels); missing UI for direct admin slot assignment (`POST /admin/bookings/assign`) & manual meeting link entry |
| `/admin/settings` | Cohort configuration, track/FAQ management, approved fee configuration | `localStorage` (`ADMIN_CONFIG_KEY`) | `GET/POST/PATCH /api/v1/admin/programmes*`, `GET/POST/PATCH /api/v1/admin/cohorts*`, `GET/POST/PATCH /api/v1/admin/tracks*` (**IMPLEMENTED Sprint A1**) | `/admin/faqs`, `/admin/coupons` (Sprint A4) | **Sprint A1 (Ready Local) / A4** | `SHARED` | `FE-06`, `FE-07` (hardcoded fees/cutoffs); fee config blocked by `BIZ-05` |
| `/contact` & Footer | Corporate enquiry & newsletter capture | External Web3Forms / `e.preventDefault()` | None | `POST /api/v1/public/contact`, `POST /api/v1/public/newsletter` | **Deferred / Out of Admission Core** | `SHARED` | `FE-12`, `FE-13`, `FE-15` (corporate site untouched in Sprint A0) |

---

## 7. Sprint A2 Admin Registration Management Handover Contracts

All Sprint A2 administrative endpoints require `HttpOnly` session cookies (`pmrg_access`) or Bearer JWT, database-backed role `admin` or `hr`, and verified `aal2` MFA assurance. `GET` endpoints do not require `X-CSRF-Token`; mutating endpoints require `X-CSRF-Token` + `Origin`.

| Capability | Existing Frontend Route | Backend Endpoint | Method | Auth / Role / MFA / CSRF | Request Schema | Response Schema | Error Responses | Status | Outstanding Frontend Work |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Candidate Listing, Search, Filters, Sort & Pagination** | `/admin` | `/api/v1/admin/students` | `GET` | Authed + `admin\|hr` + `aal2` (Safe `GET`) | Query: `search`, `programme`/`programme_id`, `cohort`/`cohort_id`, `track`/`track_id`, `application_status` (`none\|draft\|submitted\|under_review\|withdrawn`), `stage`, `document_status` (`missing\|initiated\|pending\|clean\|infected\|scan_failed`), `registered_from`, `registered_to`, `sort_by` (`registered_at\|submitted_at\|full_name\|application_status\|intern_code`), `sort_order` (`asc\|desc`), `page` (`>=1`), `page_size` (`1..100`) | `{ students: AdminStudentListItem[], page, page_size, total, sort_by, sort_order }` (includes pre-application candidates with `enrollment_id: null`) | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN` / `MFA_REQUIRED` | `IMPLEMENTED_LOCAL` | Replace `INITIAL_SAMPLE_STUDENTS` (`FE-05`), wire search/filters/pagination (`FE-03`), add `aal2` MFA prompt (`FE-18`) |
| **Admin Registration Dashboard Summary** | `/admin` | `/api/v1/admin/students/stats` | `GET` | Authed + `admin\|hr` + `aal2` (Safe `GET`) | Query: `programme`/`programme_id`, `cohort`/`cohort_id`, `registered_from`, `registered_to` | `{ summary, breakdowns: { by_programme, by_cohort, by_track }, metric_definitions, future_stages }` | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN` / `MFA_REQUIRED` | `IMPLEMENTED_LOCAL` | Add registration summary KPI cards and programme/cohort/track breakdowns in `/admin` |
| **Candidate / Enrollment Detail & Completeness** | `/admin` (Inspector) | `/api/v1/admin/students/{enrollmentId}` & `/api/v1/admin/candidates/{userId}` | `GET` | Authed + `admin\|hr` + `aal2` (Safe `GET`) | Path UUID: `enrollmentId` (falls back to `user_id` if no enrollment) or `userId` | `{ candidate, profile, enrollment, tracks, documents, resume, completeness, review: { mode: "read_only" }, next_stages_available }` | `400 INVALID_ID`, `401 UNAUTHORIZED`, `403 FORBIDDEN` / `MFA_REQUIRED`, `404 NOT_FOUND` | `IMPLEMENTED_LOCAL` | Wire admin inspector modal/drawer to backend DTOs and completeness checklist |
| **Document Metadata** | `/admin` (Inspector) | `/api/v1/files/{fileId}/metadata` | `GET` | Authed + (`owner` OR `admin\|hr` + `aal2`) | Path UUID: `fileId` | `{ file_id, owner_user_id, purpose, original_filename, declared_mime_type, detected_mime_type, size_bytes, sha256_hex, upload_status, scan_status, scan_detail, uploaded_at, scanned_at, created_at }` | `400 INVALID_ID`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` | `IMPLEMENTED_LOCAL` | Display scan status & file metadata instead of `localStorage` Base64 (`FE-11`) |
| **Clean Document Download** | `/admin` (Inspector) | `/api/v1/files/{fileId}/download-url` | `GET` | Authed + (`owner` OR `admin\|hr` + `aal2`) | Path UUID: `fileId` | `{ download_url, filename, expires_at }` (60s TTL; requires `uploaded` + `clean`) | `403 FILE_INFECTED` / `FORBIDDEN`, `409 FILE_NOT_UPLOADED` / `FILE_NOT_SCANNED_CLEAN`, `404 NOT_FOUND` | `IMPLEMENTED_LOCAL` | Replace `<iframe>` data-URL preview with signed download URL trigger (`FE-11`) |
| **Candidate Registration View (Consistency)** | `/dashboard`, `/profile` | `/api/v1/student/registration`, `/api/v1/student/profile`, `/api/v1/student/applications*` | `GET` | Authed + `student` (owner) | None / Path `applicationId` | Authoritative `candidate`, `profile`, `applications[]`, `documents[]`, `next_stages_available` | `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` | `IMPLEMENTED_LOCAL` | Wire `/dashboard` and `/profile` to authoritative endpoints; remove `"Simulate Selection"` (`FE-18`) |
| **Registration Review Mutations & CSV Export** | `/admin` | — | — | Pending Stakeholder Approval | — | — | — | `BLOCKED_BY_BUSINESS_DECISION` | Review outcomes/notes/corrections and CSV export not yet approved in BRD; do not build UI mutations speculatively |


## Sprint A4 payment handover

| Portal | Backend records |
| --- | --- |
| Candidate /payments | Own payment list, checkout, provider reconciliation, histories, refund outcomes and authenticated PDF downloads. |
| Candidate /dashboard | Admission payment and seat summary from the same student payment API. |
| Admin /admin/settings | Programme fee history and configuration alongside existing cohort reservation duration. |
| Admin /admin/payments | Filtered selected candidates, PostgreSQL statistics, exception queue, payment activation, reconciliation, receipts and refund governance. |
| Admin /admin candidate detail | Same payment detail API and authorized actions used by the payment dashboard. |

Frontend roles are presentation checks. The Go API enforces ownership, role, MFA, CSRF and provider signatures. The local mock is independently gated. See the [Cashfree checklist](CASHFREE_INTEGRATION_CHECKLIST.md) for hosted and production readiness.
