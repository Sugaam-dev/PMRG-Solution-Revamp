# Frontend Integration Guide — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment (Initial Contract Baseline)  
**Audience:** Separate Next.js Frontend Team (`src/`)  
**Important Notice:** As of Phase 0.1, **no backend endpoints are implemented or verified yet**. All endpoints listed below are **PLANNED** per [docs/API_CONTRACTS.md](API_CONTRACTS.md) and will be implemented across Phases 1–7.

---

## 1. Implementation Status Legend

- `PLANNED`: Specified in `docs/API_CONTRACTS.md`; not yet implemented in `backend/`.
- `IMPLEMENTED_LOCAL`: Implemented in Go backend and verified in local/Testcontainers tests.
- `VERIFIED_INTEGRATION`: Validated against `backend/api/openapi.yaml` and Phase 7 API workflow suite.

*(Current status of all `/api/v1` endpoints: `PLANNED`.)*

---

## 2. API Base URL & Versioning

- **Base Prefix:** `/api/v1`
- **Local Development:** Go API runs on `:8080`; Next.js proxies `/api/v1/*` to `:8080` so browser cookies remain same-origin.
- **Content-Type:** `application/json` for all API requests and responses (binary file bytes upload/download directly via short-lived Supabase Storage signed URLs).
- **OpenAPI Spec:** `backend/api/openapi.yaml` (will be initialized in Phase 1 and validated in Phase 7).

---

## 3. Authentication & Session Handling

1. **BFF `HttpOnly` Cookies (No `localStorage`):**
   - Browser clients must **not** store JWTs, refresh tokens, or roles in `localStorage` or `sessionStorage`.
   - `POST /api/v1/auth/login` and `POST /api/v1/auth/verify-email` set `HttpOnly; Secure; SameSite=Lax` cookies (`pmrg_access`, `pmrg_refresh`) plus a readable `pmrg_csrf` cookie.
   - All frontend `fetch` calls must include `credentials: "include"`.
2. **CSRF Protection:**
   - Every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`) must send the `X-CSRF-Token` header matching the `pmrg_csrf` cookie.
3. **Dual-Email Login:**
   - Users may enter either their personal email or their provisioned `@pmrgsolution.com` email in `POST /api/v1/auth/login`.
   - The Go backend resolves the alias server-side via `pmrg.user_emails` and returns uniform `401 INVALID_CREDENTIALS` on unknown, unverified, or mismatched credentials.
4. **Session Bootstrap & Refresh:**
   - Call `GET /api/v1/auth/me` on app/portal load to obtain `{ user, roles[], aal, mfa_enrolled, enrollment_summary? }`.
   - On `401 UNAUTHORIZED`, call `POST /api/v1/auth/refresh` once before redirecting to `/login`.

---

## 4. Authorization Requirements

- **Roles:** `"student" | "mentor" | "hr" | "admin"` (server-authoritative from `GET /api/v1/auth/me`).
- **Mandatory MFA (`aal2`):**
  - All `/api/v1/staff/*` and `/api/v1/admin/*` routes require `aal == "aal2"`.
  - If a privileged user logs in with `aal1`, the backend returns `403 MFA_REQUIRED`; the frontend should route them through `POST /api/v1/auth/mfa/enroll` (first time) and `POST /api/v1/auth/mfa/verify`.
- **Stage Gating:**
  - Portal routes such as `/api/v1/student/profile` require `onboarding_stage == "onboarded"` (`403 ONBOARDING_STAGE_LOCKED` otherwise).

---

## 5. Request & Response Formats

- **Canonical Naming:** JSON fields and enum values use `snake_case` (see `docs/API_CONTRACTS.md` Section 1.1 for mapping from existing `src/types/internship.ts` kebab-case values).
- **Monetary Values:**
  - All monetary fields use integer paise (`int64`, suffix `_paise`) with `"currency": "INR"` (e.g., `1200000` paise = `₹12,000.00`).
  - Never perform authoritative fee, discount, GST, or refund math on the client; render server-computed `pricing_snapshots` and quote DTOs.
- **Idempotency:**
  - Mutating endpoints such as `POST /api/v1/auth/register`, `POST /api/v1/payments/checkout`, and `POST /api/v1/student/slots/reschedule` require or support an `Idempotency-Key` header (UUIDv4 per user action).

---

## 6. Error Handling

Standard error envelope (planned):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": {},
    "request_id": "req_01J..."
  }
}
```

Key error codes documented in `docs/API_CONTRACTS.md`:
- `401`: `UNAUTHORIZED`, `INVALID_CREDENTIALS`
- `403`: `CSRF_INVALID`, `MFA_REQUIRED`, `FORBIDDEN`, `ONBOARDING_STAGE_LOCKED`, `EMAIL_NOT_VERIFIED`, `FILE_INFECTED`
- `404`: `NOT_FOUND`
- `409`: `SLOT_CAPACITY_EXHAUSTED`, `COHORT_CAPACITY_EXHAUSTED`, `INVALID_STATE_TRANSITION`, `FILE_NOT_SCANNED_CLEAN`, `IDEMPOTENCY_CONFLICT`
- `422`: `VALIDATION_ERROR`
- `429`: `RATE_LIMITED`

---

## 7. Pagination & Filtering

- **Query Parameters:** `?page=1&page_size=20` (max `100`), plus endpoint-specific filters (e.g., `?onboarding_stage=paid_awaiting_email` on `GET /api/v1/admin/students`).
- **Response Envelope:**
  ```json
  {
    "items": [],
    "pagination": {
      "page": 1,
      "page_size": 20,
      "total_items": 0,
      "total_pages": 0
    }
  }
  ```

---

## 8. File Storage Workflows (Two-Phase Signed Upload)

Replace all Base64 `FileReader` / `localStorage` / `data:` `<iframe>` logic (`FE-11`, `SEC-06`):

1. **Initiate Upload:** `POST /api/v1/files/upload-init` with `{ purpose, filename, mime_type, size_bytes }` -> receives `{ file_id, signed_upload_url, expires_at }`.
2. **Direct Upload:** Browser sends `PUT` to `signed_upload_url` directly to Supabase Private Storage.
3. **Complete & Trigger Scan:** `POST /api/v1/files/{fileId}/complete` -> backend verifies object presence, size, and magic bytes, then queues ClamAV `INSTREAM` scan (`scan_status: "pending"`).
4. **Download / Preview:** `GET /api/v1/files/{fileId}/download-url` -> returns a 60-second signed URL **only** when `upload_status == "uploaded"` and `scan_status == "clean"` (otherwise `409 FILE_NOT_SCANNED_CLEAN` or `403 FILE_INFECTED`).

---

## 9. Business State Transitions

All state machines are **strictly server-enforced** (see `docs/STATE_MACHINES.md`):
- **Onboarding:** `registered_unverified` -> `slot_booked` -> `selected` (unlocks Installment 1 `due`) -> `paid_awaiting_email` -> `onboarded` -> `completed` / `withdrawn` / `suspended`.
- **Milestones:** Students may only transition `in_progress -> submitted`; staff/mentors verify `submitted -> completed`.
- **Installments:** `upcoming -> due -> processing -> paid -> overdue / partially_refunded / refunded / waived`.

---

## 10. Frontend Mock Functionality Requiring Replacement

Before production integration, the frontend team must remove or replace:
- `src/lib/auth-context.tsx`: `localStorage` keys (`pmrg_intern_portal_v2`, `pmrg_user_role_v1`), `"admin"` substring check, `loginDemo()`, `loginAdminDemo()`, `DEMO_PROFILE`, and hardcoded `emailVerified: true` (`FE-18`, `SEC-01`, `SEC-04`, `SEC-07`).
- `src/app/(portal)/dashboard/page.tsx`: `"Simulate Selection"` (`markInteractionCompleted()`) and student milestone self-toggle buttons (`FE-18`, `SEC-02`).
- `src/components/internship/PaymentCheckoutModal.tsx`: Client-side `PAY_PMRG_*` simulation (`SEC-03`).
- `src/app/admin/page.tsx`: Ephemeral `INITIAL_SAMPLE_STUDENTS` (`FE-05`), shared `stipendPaidMap` (`FE-04`), and buggy `awaiting-email` filter (`FE-03`).
- `src/app/contact/ContactForm.tsx` & `src/components/layout/Footer.tsx`: Hardcoded Web3Forms key (`FE-12`, `SEC-05`) and stubbed newsletter submit (`FE-13`).

---

## 11. Known Limitations (Phase 0.1)

- No backend endpoints are live yet; `backend/` is not initialized until Phase 1.
- Several API behaviors depend on unresolved stakeholder decisions `BIZ-01..BIZ-14` (e.g., GST mode `BIZ-05`, coupon/refund matrix `BIZ-06`, gateway selection `BIZ-09`).
- Full-system browser E2E verification cannot occur until both backend Phases 1–7 and frontend integration are complete.

---

## 12. Integration Verification Status

| Domain | Backend API Status | OpenAPI Verified | Frontend Integration Status |
| :--- | :--- | :--- | :--- |
| System & Probes (`/health`, `/ready`, `/api/v1/health`, `/api/v1/ready`) | `IMPLEMENTED_LOCAL` (Phase 1) | `YES` (`backend/api/openapi.yaml`) | Pending Frontend Team |
| Public Catalog & Forms (`/public/*`) | `PLANNED` (Phase 3) | Pending (Phase 7) | Pending Frontend Team |
| Identity & Auth (`/api/v1/auth/*`, `/api/v1/privacy/*`, `/api/v1/admin/users/*`) | `IMPLEMENTED_LOCAL` (Phase 2; `local_test` + Supabase contract verified; live Supabase pending) | `YES` (`backend/api/openapi.yaml`) | Pending Frontend Team |
| File Storage (`/files/*`) | `PLANNED` (Phase 3) | Pending (Phase 7) | Pending Frontend Team |
| Scheduling & Onboarding (`/student/slots/*`, `/admin/students/*`) | `PLANNED` (Phase 3, 4) | Pending (Phase 7) | Pending Frontend Team |
| Finance & Payments (`/payments/*`, `/webhooks/*`, `/admin/refunds`) | `PLANNED` (Phase 5) | Pending (Phase 7) | Pending Frontend Team |
| Internship Lifecycle (`/staff/*`, `/student/*`, `/admin/stipends`) | `PLANNED` (Phase 6) | Pending (Phase 7) | Pending Frontend Team |
