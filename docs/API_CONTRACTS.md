# API Contracts & DTO Reconciliation (`/api/v1`) — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
**Base Prefix:** `/api/v1`  
**Content-Type:** `application/json` (binary files upload/download directly via short-lived Supabase Storage signed URLs)  
**Monetary Fields:** Always integer paise (`int64`, suffix `_paise`) + explicit `"currency": "INR"`.

---

## 1. Frontend-to-Backend Enum & DTO Normalization

Current frontend types (`src/types/internship.ts`) use kebab-case strings, client-only fields (`resumeDataUrl`, `isBookedByOther`), and lack `mentor`/`hr` roles, `refunds`, `appeals`, `workLogs`, and `stipendPayouts`.

### 1.1 Canonical Enum Mapping Table

| Domain Concept | Existing Frontend (`src/types/internship.ts`) | Backend Canonical Enum (`API & DB`) | Notes |
| :--- | :--- | :--- | :--- |
| `UserRole` | `"student" \| "admin"` | `"student" \| "mentor" \| "hr" \| "admin"` | Frontend must stop reading role from `localStorage` and fetch from `GET /api/v1/auth/me`. |
| `OnboardingStage` | `"slot-booked" \| "selected" \| "paid-awaiting-email" \| "onboarded"` | `"registered_unverified" \| "slot_booked" \| "selected" \| "rejected" \| "paid_awaiting_email" \| "onboarded" \| "completed" \| "withdrawn" \| "suspended"` | Server-authoritative; never writable by client. |
| `InteractionStatus` | `"slot-selected" \| "completed"` | `"pending" \| "slot_selected" \| "completed" \| "no_show" \| "cancelled"` | Driven by booking + admin decision. |
| `InstallmentId` / `Code` | `"m1-3" \| "m4-6"` | `installment_number: 1 \| 2`, `code: "m1-3" \| "m4-6"` | Keep `"m1-3" \| "m4-6"` as `code` alongside UUID `id`. |
| `InstallmentStatus` | `"paid" \| "due" \| "upcoming"` | `"upcoming" \| "due" \| "processing" \| "paid" \| "overdue" \| "partially_refunded" \| "refunded" \| "waived"` | Frontend `PaymentsPage` maps badge/label dynamically from status & `due_label` (never hardcodes `"Due Now (Month 2)"`). |
| `Pathway` | `"pending-review" \| "ppo" \| "improvement"` | `"pending_review" \| "ppo" \| "improvement"` | Computed/assigned at Month-3 evaluation finalization. |
| `PPOStatus` | `"evaluating" \| "shortlisted" \| "offered"` | `"evaluating" \| "shortlisted" \| "offered" \| "declined" \| "not_selected"` | Separated from completion certificate issuance! |
| `MilestonePhase` | `"foundation" \| "track" \| "capstone" \| "live-project"` | `"foundation" \| "track" \| "capstone" \| "live_project"` | Standardized snake_case. |
| `MilestoneStatus` | `"completed" \| "in-progress" \| "locked"` | `"locked" \| "in_progress" \| "submitted" \| "completed"` | Student can only move `in_progress -> submitted`; staff verifies `completed`. |
| `TechnicalTrackId` | `"fullstack-web"`, `"backend-microservices"`, etc. | `track_slug` (`"fullstack-web"`, etc.) + `track_id` (UUID) | Keep kebab-case `slug` stable for URLs (`/register?track=fullstack-web`). |

### 1.2 Required Frontend DTO Changes (`src/types/internship.ts` — Separate Frontend Team Handover Dependency)
1. Replace `amount: number` (rupees) on `InstallmentRecord` and `AdminConfig` with `amount_paise: number` (and server-formatted display helpers) + `base_amount_paise`, `discount_paise`, `tax_paise`, `net_amount_paise`, `paid_paise`, `refunded_paise`, `invoice_number`.
2. Remove `resumeDataUrl` from `InternProfile`; replace with `resume_file: { file_id, filename, size_bytes, scan_status, upload_status }`.
3. Replace `isBookedByOther: boolean` on `InterviewSlot` with `capacity: number`, `booked_count: number`, `available_seats: number`, `status: "open" | "blocked" | "cancelled"`, `starts_at: string`, `ends_at: string`.
4. Add `StipendPayoutDTO` (`id`, `month_number`, `amount_paise`, `status`, `payout_reference`, `paid_at`) per student instead of static array / shared admin `stipendPaidMap`.
5. Add `WeeklyWorkLogDTO`, `EvaluationAppealDTO`, `IssuedCredentialDTO`, and `NotificationDTO`.
6. Update `src/lib/auth-context.tsx` to wrap `GET /api/v1/auth/me` + cookie session state rather than `localStorage` persistence.

---

## 2. Standard Conventions Across All Endpoints

- **Auth & Cookies:** Browser clients authenticate with `HttpOnly` `pmrg_access` + `pmrg_refresh` cookies and send `X-CSRF-Token` on all mutating non-webhook requests. Service/CLI clients may also use `Authorization: Bearer <jwt>` where CSRF is inapplicable.
- **MFA Rule:** Any endpoint authorized for `mentor`, `hr`, or `admin` requires `aal == "aal2"` unless explicitly marked otherwise (`MFA_REQUIRED` `403`).
- **Pagination:** List endpoints accept `?page=1&page_size=20` (max `100`) and return `{ "items": [...], "pagination": { "page", "page_size", "total_items", "total_pages" } }`.
- **Common Error Codes:** `UNAUTHORIZED` (401), `INVALID_CREDENTIALS` (401), `CSRF_INVALID` (403), `MFA_REQUIRED` (403), `FORBIDDEN` (403), `ONBOARDING_STAGE_LOCKED` (403), `EMAIL_NOT_VERIFIED` (403), `NOT_FOUND` (404), `VALIDATION_ERROR` (422), `IDEMPOTENCY_CONFLICT` (409/422), `SLOT_CAPACITY_EXHAUSTED` (409), `COHORT_CAPACITY_EXHAUSTED` (409), `INVALID_STATE_TRANSITION` (409), `FILE_NOT_SCANNED_CLEAN` (409), `RATE_LIMITED` (429).

---

## 3. Complete `/api/v1` Endpoint Inventory

### 3.1 System & Public Marketing Endpoints

| Method & Route | Screen / Flow | Auth & Roles | Request DTO | Response DTO | Validation & Preconditions | Idempotency | DB Side Effects & Audit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/health` | Infra liveness | Public | — | `{ status, timestamp }` | None | Safe/Idempotent | None |
| `GET /api/v1/ready` | Infra readiness | Public | — | `{ db, jwks, status }` | Checks PG pool + JWKS loaded | Safe/Idempotent | None |
| `GET /api/v1/public/programme` | `/internship`, `/register`, `/payments` | Public | `?cohort_code=` | `{ cohort, tracks[], faqs[], active_rubric_summary }` | Returns active/open cohort config (`monthly_fee_paise`, `ppo_stipend_paise`, `cutoff_score`, `min_attendance_bps`) | Safe/Idempotent | Read `cohorts`, `tracks`, `programme_faqs`, `rubric_versions` |
| `GET /api/v1/public/slots` | `/register` Step 3 | Public | `?cohort_id=` | `{ slot_duration_minutes, days: [{ id, date, day_label, slots: [{ id, starts_at, ends_at, duration_minutes, available_seats, is_available }] }] }` | Active days only; omits booker PII | Safe/Idempotent | Read `interview_days`, `interview_slots` |
| `POST /api/v1/public/contact` | `/contact` (`?type=...`) | Public + CSRF/Turnstile | `{ inquiry_type, full_name, email, phone, organization, role_title?, service_interest, message, consent_accepted }` | `{ inquiry_id, reference_code, submitted_at }` (`201`) | Valid email/phone, `message >= 10` chars, `consent_accepted=true` | Optional `Idempotency-Key` | Insert `consent_records`, `contact_inquiries`, `outbox_events(CONTACT_INQUIRY)` |
| `POST /api/v1/public/newsletter` | Footer newsletter form | Public + RateLimit | `{ email, consent_accepted }` | `{ status, message }` (`202`) | Valid email, `consent_accepted=true` | Naturally idempotent by normalized email | Upsert `newsletter_subscriptions`, insert `consent_records`, `outbox_events` |

### 3.2 Authentication & Session Endpoints

| Method & Route | Screen / Flow | Auth & Roles | Request DTO | Response DTO | Preconditions & Error Codes | Idempotency | DB & Audit Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/register` | `/register` | Public + RateLimit | `{ full_name, email, phone, password, college, degree, graduation_year, city, track_slugs[], resume_file_id?, slot_id?, accepted_terms, accepted_privacy }` | `{ user_id, intern_code, onboarding_stage, verification_required: true }` (`201`) | `cohort.registration_open = true`; `email` not in `user_emails`; valid active `track_slugs`; `accepted_terms & accepted_privacy`; if `slot_id` given, slot must be open (`SLOT_CAPACITY_EXHAUSTED`). | **Required** (`Idempotency-Key`) | Supabase Auth user creation + TX insert `app_users`, `user_roles(student)`, `user_emails`, `student_profiles`, `enrollments`, `enrollment_tracks`, optional atomic `interview_bookings`, `consent_records`, `outbox_events`, `audit_logs`. |
| `POST /api/v1/auth/verify-email` | `/verify-email` | Public + RateLimit | `{ email, token, type: "signup" \| "otp" }` | `{ verified: true, user }` (`200`) | Matches Supabase OTP/token (`INVALID_OTP` 400) | Safe retry on verified user | Set `user_emails.verified_at=now()`, `is_login_enabled=true`, `app_users.status='active'`, `enrollments.onboarding_stage` -> `slot_booked` (if slot booked); sets session cookies; `audit_logs`. |
| `POST /api/v1/auth/resend-verification` | `/verify-email` | Public + RateLimit | `{ email }` | `{ message }` (`202`) | Always returns `202` (anti-enumeration) | Rate-limited | Enqueue verification resend if unverified. |
| `POST /api/v1/auth/login` | `/login` | Public + RateLimit | `{ email, password }` | `{ user, roles, mfa_required, aal }` (`200`) | Looks up personal OR verified login-enabled company email; uniform `401 INVALID_CREDENTIALS` on mismatch/unverified. | Safe | Updates `app_users.last_login_at`; sets `HttpOnly` access/refresh cookies + CSRF cookie; `audit_logs(USER_LOGIN)`. |
| `POST /api/v1/auth/refresh` | Global session | Refresh Cookie | `{}` | `{ aal, expires_at }` (`200`) | Valid refresh token + `app_users.status='active'` | Safe | Rotates `pmrg_access` & `pmrg_refresh` cookies. |
| `POST /api/v1/auth/logout` | Portal / Admin sidebar | Authenticated | `{ all_sessions?: boolean }` | `{ logged_out: true }` (`200`) | Valid access/refresh session | Idempotent | Calls Supabase signOut; sets `app_users.tokens_valid_after = now()`; clears cookies; `audit_logs(USER_LOGOUT)`. |
| `POST /api/v1/auth/forgot-password` | `/forgot-password` | Public + RateLimit | `{ email }` | `{ message }` (`202`) | Always returns `202` (anti-enumeration) | Rate-limited | Triggers Supabase recovery if verified email exists; `audit_logs`. |
| `POST /api/v1/auth/reset-password` | Password recovery | Recovery Token | `{ token, new_password }` | `{ reset: true }` (`200`) | Password >= 8 chars | Single-use token | Updates password in Supabase Auth; updates `tokens_valid_after=now()`; `audit_logs`. |
| `GET /api/v1/auth/me` | Layout bootstrap | Authenticated | — | `{ user, roles[], aal, mfa_enrolled, enrollment_summary? }` | `app_users.status='active'` | Safe/Idempotent | Read `app_users`, `user_roles`, `user_emails`, `enrollments`. |
| `POST /api/v1/auth/mfa/enroll` | Staff MFA setup | Authenticated (`mentor\|hr\|admin`) | `{ friendly_name }` | `{ factor_id, qr_svg_or_uri, secret }` | Role requires MFA | Idempotent per unverified check | Calls Supabase MFA enroll; `audit_logs`. |
| `POST /api/v1/auth/mfa/verify` | Staff MFA login | Authenticated | `{ factor_id, code }` | `{ aal: "aal2" }` (`200`) | Valid 6-digit TOTP | Single-use TOTP window | Refreshes `pmrg_access` cookie to `aal2`; `audit_logs(MFA_VERIFIED)`. |

### 3.3 Private File Storage Endpoints

| Method & Route | Screen / Flow | Auth & Roles & Ownership | Request DTO | Response DTO | Preconditions & Error Codes | Idempotency | DB & Audit Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/v1/files/upload-init` | `/register`, `/profile`, `/performance` appeal | Authenticated (`student\|admin\|hr\|mentor`) + verified email | `{ purpose, filename, mime_type, size_bytes }` | `{ file_id, signed_upload_url, bucket, object_key, expires_at }` (`201`) | Whitelisted MIME/ext (`pdf`, `doc`, `docx`, `png`, `jpg`), `size_bytes <= 5MB` (`resume`) / `10MB` (`appeal_evidence`). | Optional `Idempotency-Key` | Insert `stored_files(initiated, pending)`; request Supabase Storage signed upload URL; `audit_logs`. |
| `POST /api/v1/files/{fileId}/complete` | Upload callback | Owner only (`owner_user_id = currentUser.ID`) | `{}` | `{ file_id, upload_status: "uploaded", scan_status: "pending" }` (`202`) | `upload_status == initiated`, not expired, object present in Supabase Storage within byte limit & valid magic bytes. | Idempotent | Update `stored_files(uploaded)`; insert `outbox_events(SCAN_FILE)` + `audit_logs`. |
| `GET /api/v1/files/{fileId}/download-url` | Admin resume view, Student credential/resume download | Owner OR `admin`/`hr` OR assigned `mentor` (for mentee resume/appeal only) | — | `{ download_url, filename, expires_at }` (`200`) | **`upload_status == 'uploaded' AND scan_status == 'clean'`** (`409 FILE_NOT_SCANNED_CLEAN` / `403 FILE_INFECTED`). | Safe | Generates 60s Supabase Storage signed URL; `audit_logs(FILE_DOWNLOAD_SIGNED)`. |

### 3.4 Student Portal Endpoints (Ownership: `enrollment.student_id == currentStudent.ID`)

| Method & Route | Screen / Flow | Auth & Roles | Request DTO | Response DTO | Preconditions & Error Codes | Idempotency | DB & Audit Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/student/dashboard` | `/dashboard` | `student` (verified) | — | `{ profile, enrollment, booked_slot?, meeting_link?, installments[], notifications_unread_count, kpis, milestones[], capstone }` | Active enrollment | Safe | Read `enrollments`, `interview_bookings`, `installments`, `enrollment_milestones`, `notifications`. |
| `GET /api/v1/student/profile` | `/profile` | `student` | — | `{ intern_code, full_name, personal_email, company_email?, phone, college, degree, graduation_year, city, github_url, linkedin_url, resume_file, payout_masked, payout_ifsc, tracks[] }` | `onboarding_stage == 'onboarded'` (`ONBOARDING_STAGE_LOCKED` 403) | Safe | Read `student_profiles`, `user_emails`, `stored_files`. |
| `PATCH /api/v1/student/profile` | `/profile` | `student` | `{ full_name?, phone?, college?, degree?, graduation_year?, city?, github_url?, linkedin_url?, resume_file_id?, payout_upi_or_account?, payout_ifsc? }` | Updated profile DTO (`200`) | `onboarding_stage == 'onboarded'`; ignores/rejects changes to `email`, `company_email`, `intern_code`; `resume_file_id` must belong to user & be `uploaded`. | Safe | Update `app_users`, `student_profiles` (encrypt payout); `audit_logs(PROFILE_UPDATED)`. |
| `POST /api/v1/student/slots/book` | `/dashboard` (if unregistered slot) | `student` (verified) | `{ slot_id }` | `{ booking }` (`201`) | `onboarding_stage IN ('registered_unverified','slot_booked')` and no existing `confirmed` booking; slot open & `booked_count < capacity`. | **Required** | Atomic slot increment + insert `interview_bookings` + `outbox_events` + `audit_logs`. |
| `POST /api/v1/student/slots/reschedule` | `/dashboard` | `student` | `{ new_slot_id, reason? }` | `{ booking }` (`200`) | Existing `confirmed` booking outside cutoff window; new slot open & `< capacity`. | **Required** | Lock both slots by ID order; decrement old, increment new, mark old `rescheduled`, insert new `confirmed`; `outbox_events` + `audit_logs`. |
| `POST /api/v1/student/slots/cancel` | `/dashboard` | `student` | `{ reason? }` | `{ cancelled: true }` (`200`) | Existing `confirmed` booking | Safe | Mark `cancelled`, decrement `booked_count`, `outbox_events` + `audit_logs`. |
| `GET /api/v1/student/performance` | `/performance` | `student` | — | `{ evaluation?, criteria_scores[], appeals[], attendance_bps, pathway, ppo_status, rubric_thresholds }` | `onboarding_stage IN ('onboarded','completed')` | Safe | Read `evaluations`, `evaluation_scores`, `rubric_versions`, `evaluation_appeals`. |
| `GET /api/v1/student/work-logs` | `/dashboard` | `student` | `?page=&page_size=` | Paginated `WeeklyWorkLogDTO[]` | `onboarding_stage == 'onboarded'` | Safe | Read `weekly_work_logs`. |
| `POST /api/v1/student/work-logs` | `/dashboard` | `student` | `{ week_start_date, hours_logged, summary, deliverable_links[] }` | `WeeklyWorkLogDTO` (`201`) | `onboarding_stage == 'onboarded'`, `hours_logged <= 120` | Safe/Upsert per week | Upsert `weekly_work_logs`, `audit_logs`. |
| `POST /api/v1/student/milestones/{milestoneId}/submit` | `/dashboard` | `student` | `{ submission_url }` | Updated `EnrollmentMilestoneDTO` (`200`) | `onboarding_stage == 'onboarded'`, milestone status `in_progress` | Safe | Updates status -> `submitted` (NOT `completed`); `outbox_events(MILESTONE_SUBMITTED)` + `audit_logs`. |
| `POST /api/v1/student/evaluations/{evaluationId}/appeal` | `/performance` | `student` | `{ reason, evidence_file_id? }` | `EvaluationAppealDTO` (`201`) | Evaluation `finalized`, within appeal window, no open appeal exists. | **Required** | Insert `evaluation_appeals`, evaluation status -> `appealed`, `outbox_events` + `audit_logs`. |
| `GET /api/v1/student/notifications` | `/dashboard` | `student` | `?page=&page_size=&unread_only=` | Paginated `NotificationDTO[]` | Authenticated | Safe | Read `notifications`. |
| `POST /api/v1/student/notifications/{id}/read` | `/dashboard` | `student` | `{}` | `{ read_at }` (`200`) | Owner | Idempotent | Update `notifications.read_at = now()`. |
| `GET /api/v1/student/credentials` | `/performance` | `student` | — | `{ credentials: [{ id, type, serial_number, status, issued_at, file_id }] }` | Authenticated owner | Safe | Read `issued_credentials`. |
| `POST /api/v1/privacy/requests` | `/profile` / `/privacy-policy` | Authenticated or verified email | `{ request_type, details }` | `{ request_id, status }` (`201`) | Valid DPDP type (`access|correction|erasure|withdraw_consent|grievance`) | **Required** | Insert `privacy_requests`, `outbox_events(DPDP_REQUEST)` + `audit_logs`. |

### 3.5 Financial & Webhook Endpoints

| Method & Route | Screen / Flow | Auth & Roles | Request DTO | Response DTO | Preconditions & Error Codes | Idempotency | DB & Audit Side Effects |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/v1/student/payments/quote` | `/payments` | `student` (owner) | `{ installment_code: "m1-3"\|"m4-6", coupon_code? }` | `{ base_amount_paise, discount_paise, tax_paise, net_amount_paise, currency: "INR", coupon_valid, pricing_hash }` | `onboarding_stage` permits payment (`selected` or later) | Safe | Read-only pricing calculation via cohort & coupon rules. |
| `POST /api/v1/student/payments/checkout` | `/payments` | `student` (owner) | `{ installment_code, coupon_code? }` | `{ payment_attempt_id, provider, provider_order_id, amount_paise, currency: "INR", checkout_payload }` (`201`) | `installment.status IN ('due','overdue')`; if `m1-3`, `onboarding_stage == 'selected'`; coupon valid & within `max_redemptions`. | **Required** (`Idempotency-Key`) | Atomic coupon reservation (`coupon_redemptions`), `pricing_snapshots` / `installments` update, `payment_attempts(pending)`, `idempotency_records`, `audit_logs`. |
| `GET /api/v1/student/payments` | `/payments` | `student` (owner) | — | `{ installments[], attempts[], refunds[], stipends[] }` | Authenticated student | Safe | Read `installments`, `payment_attempts`, `refunds`, `stipend_payouts`. |
| `GET /api/v1/student/payments/invoices/{installmentId}` | `/payments` receipt | `student` (owner) or `admin`/`hr` | — | `{ invoice_number, issued_at, student_snapshot, line_items[], base_paise, discount_paise, tax_paise, total_paise, currency }` | `installment.status IN ('paid','partially_refunded','refunded')` | Safe | Read `installments`, `pricing_snapshots`, `payment_attempts`. |
| `POST /api/v1/webhooks/payments/{provider}` | Gateway callback | Signed Webhook (No cookies/CSRF) | Raw provider JSON + signature header | `{ received: true }` (`200`) | Valid HMAC signature + replay window; `UNIQUE (provider, external_event_id)` dedup | **Durable** via `webhook_events` | Insert `webhook_events`; lock `payment_attempt` & `installment`; capture -> `paid` + `invoice_sequences` + advance `onboarding_stage` (if M1-3) + `email_provisioning_jobs` + `outbox_events` + `audit_logs`; duplicate capture -> `duplicate_captured`. |

### 3.6 Admin, HR & Mentor Endpoints (All require DB Role + JWT `aal == "aal2"`)

| Method & Route | Screen / Flow | Authorized Roles | Request / Purpose | Key Preconditions & Side Effects |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/admin/cohorts/{cohortId}` | `/admin/settings` | `admin`, `hr` | Fetch full cohort configuration | Returns `CohortDTO` + active `rubric_version` + `tracks` + `faqs`. |
| `PATCH /api/v1/admin/cohorts/{cohortId}` | `/admin/settings` | `admin` | Update `registration_open`, `max_seats`, `monthly_fee_paise`, `ppo_stipend_paise`, `slot_duration_minutes`, `cutoff_score`, `min_attendance_bps`, `installment2_due_month`, `tax_rate_bps`, `tax_inclusive` | Validations on positive integer paise & bounds; updates future snapshots only; `audit_logs`. |
| `POST /api/v1/admin/cohorts/{cohortId}/rubric-versions` | `/admin/settings` | `admin`, `hr` | `{ name, cutoff_score, min_attendance_bps, criteria: [{ code, label, description, weight }] }` | **Rejects unless `SUM(weight) == 100`** (`422`); inserts immutable `rubric_versions` + `rubric_criteria` & switches `is_active`; `audit_logs`. |
| `POST/PATCH/DELETE /api/v1/admin/tracks` | `/admin/settings` | `admin` | Manage track catalog (`slug`, `title`, `short_title`, `tools`, `is_active`) | `DELETE` soft-deactivates if referenced by enrollments. |
| `POST/PATCH/DELETE /api/v1/admin/faqs` | `/admin/settings` | `admin` | Manage cohort/programme FAQs | Ordered CRUD + `audit_logs`. |
| `GET/POST/DELETE /api/v1/admin/cohorts/{cohortId}/days` & `.../days/{dayId}` | `/admin/slots` | `admin`, `hr` | Add or remove interview dates | `DELETE` blocked (`409`) if active confirmed bookings exist. |
| `POST/PATCH/DELETE /api/v1/admin/days/{dayId}/slots` & `/admin/slots/{slotId}` | `/admin/slots` | `admin`, `hr` | Create slot, block/unblock, adjust capacity, delete empty slot | Cannot reduce capacity `< booked_count` or delete if `booked_count > 0`. |
| `GET /api/v1/admin/students` | `/admin` | `admin`, `hr`, `mentor` (mentors scoped to assigned mentees) | `?search=&stage=&company_email_status=&track=&cohort_id=&page=&page_size=` | Fixes broken `awaiting-email` filter cleanly in SQL (`onboarding_stage = 'paid_awaiting_email'` / `NOT EXISTS company email`); paginated. |
| `POST /api/v1/admin/students` | `/admin` Add Student | `admin`, `hr` | Create student + enrollment persistently (`Idempotency-Key`) | Replaces ephemeral `sampleList` `useState`; provisions Supabase user invite/placeholder + `enrollments`. |
| `GET/PATCH /api/v1/admin/students/{enrollmentId}` | `/admin` Inspector | `admin`, `hr`, `mentor` (assigned only) | View full student dossier; update mentor, capstone title/repo | Enforces mentor scoping; redacts encrypted payout account to masked format for non-finance roles. |
| `POST /api/v1/admin/bookings/{bookingId}/meeting-link` | `/admin` Tab 1 | `admin`, `hr` | `{ meeting_join_url?, auto_generate?: boolean }` | Validates `https://` URL or calls `MeetingProvider`; updates booking + `outbox_events` + `audit_logs`. |
| `POST /api/v1/admin/bookings/{bookingId}/reschedule` | `/admin` Tab 1 | `admin`, `hr` | `{ new_slot_id, reason }` | Atomic slot swap + `outbox_events` + `audit_logs`. |
| `POST /api/v1/admin/bookings/{bookingId}/decision` | `/admin` Tab 1 | `admin`, `hr` | `{ decision: "selected" \| "rejected" \| "no_show", notes? }` | On `selected`: creates immutable `pricing_snapshot` + `installments` (`m1-3`=`due`, `m4-6`=`upcoming`) + `outbox_events`. |
| `POST /api/v1/admin/students/{enrollmentId}/company-email` | `/admin` Tab 3 | `admin` | `{ company_email }` | Validates `@pmrgsolution.com` + global uniqueness in `user_emails`; requires `paid_awaiting_email`; marks `email_provisioning_jobs=provisioned`, `enrollments=onboarded`, unlocks initial milestones; `outbox_events` + `audit_logs`. |
| `POST /api/v1/staff/enrollments/{enrollmentId}/attendance` | Staff Portal | `mentor`, `hr`, `admin` | `{ session_date, session_type, status, notes? }` | Recomputes `enrollments.attendance_bps` deterministically inside TX; `audit_logs`. |
| `PATCH /api/v1/staff/work-logs/{workLogId}/review` | Staff Portal | `mentor`, `hr`, `admin` | `{ status: "approved" \| "revision_requested", review_comment? }` | Mentor ownership checked (`enrollment.mentor_user_id == actor`). |
| `PATCH /api/v1/staff/enrollments/{enrollmentId}/milestones/{milestoneId}` | Staff Portal | `mentor`, `hr`, `admin` | `{ status: "in_progress" \| "completed" }` | Records `verified_by`, `verified_at`, `audit_logs`. |
| `POST /api/v1/staff/enrollments/{enrollmentId}/evaluations` | `/admin` Tab 2 | `mentor`, `hr`, `admin` | `{ checkpoint, scores: [{ criterion_id, score, feedback? }], conduct_satisfactory, remarks }` | Validates `0 <= score <= criterion.weight` on pinned rubric version; computes `total_score`. |
| `POST /api/v1/admin/evaluations/{evaluationId}/finalize` | `/admin` Tab 2 | `hr`, `admin` | `{ override_pathway?, remarks? }` | Computes PPO eligibility (`total_score >= cutoff AND attendance >= min_attendance AND conduct_satisfactory`); updates `enrollments.pathway`; creates Months 4–6 `stipend_payouts` if `ppo`. |
| `PATCH /api/v1/admin/appeals/{appealId}` | Admin / HR | `hr`, `admin` | `{ status: "upheld" \| "adjusted" \| "rejected", revised_total_score?, decision_notes }` | Re-evaluates pathway & stipend rows if score adjusted; `outbox_events` + `audit_logs`. |
| `POST /api/v1/admin/installments/{installmentId}/trigger-due` | `/admin` Tab 3 | `admin`, `hr` | `{}` | Moves `m4-6` `upcoming -> due` + `outbox_events`. |
| `POST /api/v1/admin/installments/{installmentId}/mark-paid` | `/admin` Tab 3 | `admin` | `{ method, reference_id, paid_at? }` (`Idempotency-Key`) | Records `manual` `payment_attempts(captured)`, transitions installment `paid`, generates invoice sequence, advances `selected -> paid_awaiting_email` if `m1-3`; `audit_logs`. |
| `POST /api/v1/admin/payments/{attemptId}/refund` | Admin Finance | `admin` | `{ amount_paise, reason }` (`Idempotency-Key`) | Checks `amount_paise <= (installment.paid_paise - installment.refunded_paise)`; calls `PaymentGateway.CreateRefund`; updates `refunds` & `installments.refunded_paise`; `audit_logs`. |
| `GET/POST/PATCH /api/v1/admin/coupons` | `/admin/settings` | `admin` | CRUD coupon definitions | Validates code uppercase, dates, % <= 100; `audit_logs`. |
| `POST /api/v1/admin/stipends/{stipendId}/approve` & `.../mark-paid` | `/admin` Tab 3 | `hr`, `admin` | `{ payout_reference?, payout_method? }` (`Idempotency-Key`) | Enforces `pathway == 'ppo'`, attendance, Installment 2 standing, student payout details; **fixes shared stipend map defect**; `outbox_events` + `audit_logs`. |
| `POST /api/v1/admin/enrollments/{enrollmentId}/credentials` | `/admin` Tab 2 | `hr`, `admin` | `{ credential_type: "completion_certificate" \| "ppo_offer_letter" }` (`Idempotency-Key`) | Generates PDF -> stores private file (`clean`) -> inserts `issued_credentials` -> `outbox_events` + `audit_logs`. |
| `GET /api/v1/admin/audit-logs` & `GET/PATCH /api/v1/admin/privacy-requests/{id}` | Admin Compliance | `admin` | Paginated audit trail & DPDP privacy request resolution | Read-only audit queries; privacy actions log resolution & trigger soft-delete/export. |

---

## 4. Admission Milestone Contract Classification & Cashfree Planning (Sprint A0)

### 4.1 Approved Admission Sequence & Access Requirements

```text
Registration → Application → Interview Scheduling → Interview Evaluation → Selection → Payment Eligibility → Verified Payment → Admission Completion
```

- **Pre-Selection Payment Block:** Payment quote and order creation endpoints MUST reject any candidate whose `onboarding_stage` has not reached `selected` (candidates must not pay before registration or interview).
- **Single Authoritative Source:** Candidate read endpoints (`/api/v1/student/*`) and Admin read endpoints (`/api/v1/admin/*`) MUST query the same authoritative PostgreSQL records (`pmrg.*`).
- **Access Control:**
  - **Candidate (`student`):** Authenticated via `RequireAuth`; strictly scoped to `enrollment.student_id == actor.UserID` (IDOR-enforced server-side).
  - **Admin (`admin`, `hr`):** Authenticated via `RequireAuth` + `RequireRoles("admin", "hr")` + `RequireMFA_AAL2` (`aal == "aal2"`) + `RequireCSRF` on mutations.

### 4.2 Endpoint Implementation Status & Classification

| Category | Endpoints | Status | Notes / Blockers |
| :--- | :--- | :--- | :--- |
| **Existing Implemented (19 Paths)** | `GET /health`, `GET /ready`, `GET /api/v1/health`, `GET /api/v1/ready`, `POST /api/v1/auth/login`, `/refresh`, `/verify-email`, `/resend-verification`, `/forgot-password`, `/logout`, `/reset-password`, `/mfa/enroll`, `/mfa/verify`, `GET /api/v1/auth/me`, `GET/POST /api/v1/privacy/consents`, `GET/POST /api/v1/privacy/requests`, `POST/DELETE /api/v1/admin/users/{userId}/roles*`, `PATCH /api/v1/admin/users/{userId}/status` | **IMPLEMENTED (Local)** | Verified in `local_test` mode; hosted Supabase Auth verification pending (`docs/SUPABASE_INTEGRATION_CHECKLIST.md`). |
| **Planned — Sprint A1 (Registration)** | `GET /api/v1/public/programme`, `POST /api/v1/auth/register`, `POST /api/v1/files/upload-init`, `POST /api/v1/files/{id}/complete`, `GET /api/v1/files/{id}/download-url`, candidate registration/application read API | **PLANNED (Not Implemented)** | Partially blocked by `BIZ-01` (age/minors), `BIZ-02` (max tracks), `BIZ-03` (seat consumption). |
| **Implemented (Local) — Sprint A2 (Admin Reg)** | `GET /api/v1/admin/students` (search, programme/cohort/track/status/document/date filters, sorting, pagination), `GET /api/v1/admin/students/stats`, `GET /api/v1/admin/students/{enrollmentId}` (also resolves `user_id` for pre-application candidates), `GET /api/v1/admin/candidates/{userId}`, `GET /api/v1/files/{fileId}/metadata`, `GET /api/v1/files/{fileId}/download-url` | **IMPLEMENTED (Local)** | Enforces `admin`/`hr` + `aal2` MFA. Review mutation workflows & CSV export remain pending stakeholder approval. |
| **Planned — Sprint A3 (Interviews)** | `GET /api/v1/public/slots`, `POST /api/v1/student/slots/book`, `/reschedule`, `/cancel`, `GET/POST/PATCH/DELETE /api/v1/admin/cohorts/{id}/days*` & `/admin/slots*`, `POST /api/v1/admin/bookings/{id}/meeting-link`, `/reschedule`, `/decision`, candidate & admin interview read APIs | **PLANNED (Not Implemented)** | Online interviews with manually supplied meeting links approved (`BIZ-09`). Slot duration, cutoff, capacity, cancellation/reschedule rules blocked by `BIZ-04`. |
| **Proposed Contract Change — Sprint A3** | `POST /api/v1/admin/bookings/assign` (Admin direct slot assignment for a candidate enrollment) | **PROPOSED (New Contract)** | Required by approved dual-mode scheduling (candidate booking + admin assignment). Must share atomic capacity lock (`booked_count < capacity`) with `POST /student/slots/book`. |
| **Planned / Blocked — Sprint A4 (Cashfree Payments)** | `POST /api/v1/student/payments/quote`, `POST /api/v1/student/payments/checkout`, `GET /api/v1/student/payments`, `GET /api/v1/student/payments/invoices/{id}`, `POST /api/v1/webhooks/payments/cashfree`, admin payment read/reconciliation/refund APIs | **BLOCKED BY BIZ DECISIONS** | **Blocked by `BIZ-05`** (fee structure & amount undecided — `m1-3`/`m4-6` installment assumptions in Section 3.5 must not be finalized until approved), `BIZ-06` (coupons/refunds), `BIZ-07` (overdue rules), `BIZ-09` (Cashfree merchant/webhook credentials). |
| **Planned — Sprint A5 (Admission Gate)** | Candidate & admin admission dashboard APIs, `GET /api/v1/admin/audit-logs`, `GET/PATCH /api/v1/admin/privacy-requests/{id}` | **PLANNED (Not Implemented)** | Depends on Sprints A1–A4. |
| **Deferred (Post-Admission)** | `POST /api/v1/admin/students/{id}/company-email`, `/student/work-logs`, `/student/performance`, `/student/milestones/*`, `/staff/*`, `/admin/evaluations/*`, `/admin/stipends/*`, `/admin/credentials` | **DEFERRED** | Deferred until Sprint A5 Admission Milestone acceptance. |

### 4.3 Approved Payment Provider & Future Payment Requirements (Cashfree)

- **Approved Payment Gateway:** **Cashfree** (adapter behind `PaymentGateway` interface + deterministic local mock for dev/tests; follow official Cashfree documentation when Sprint A4 begins).
- **Mandatory Payment Invariants:**
  1. **Server-Authoritative Fee Calculation:** Amounts computed strictly server-side from approved fee configuration (never from client request payloads).
  2. **Integer Minor-Unit Representation:** All monetary values stored and calculated in integer paise (`int64` in Go, `BIGINT` in PostgreSQL, currency `INR`).
  3. **Verified Payment Status:** Admission status transitions occur only after server-side signature verification and/or Cashfree order verification.
  4. **Webhook Signature Validation:** `POST /api/v1/webhooks/payments/cashfree` MUST verify Cashfree HMAC signature and replay window on raw request body.
  5. **Idempotent Processing & Duplicate Prevention:** Enforce `Idempotency-Key` on order creation and `UNIQUE (provider, external_event_id)` on `webhook_events`; guard against duplicate captures.
  6. **Reconciliation:** Support server-side order status reconciliation with Cashfree APIs for missed/delayed webhooks.
  7. **Consistent Views:** Candidate payment history/receipts and Admin payment management read from the same `payment_attempts` / `installments` / `refunds` records.
  8. **No Sensitive Card Storage:** Never store raw card numbers, CVV, UPI PINs, or sensitive payment credentials in `pmrg.*`.
  9. **Zero Trust in Frontend Claims:** Never trust frontend payment-success callbacks or modal confirmations without backend verification.


## Sprint A4 implemented payment API

This section supersedes the earlier planned financial paths where their installment and invoice assumptions differ from the approved A4 workflow. See the [OpenAPI schemas](../backend/api/openapi.yaml). All browser routes require the existing HttpOnly session. Browser mutations additionally require CSRF. Financial admin operations require the DB admin role and aal2. Student resources are ownership scoped. Signed provider webhooks require neither session nor CSRF.

| Method and path under /api/v1 | Effect and key validation |
| --- | --- |
| GET /student/payments and /student/payments/{enrollment} | Own eligibility, selection, reservation, immutable obligation, order, attempts, receipt references and permitted refund outcomes. Read-only. |
| POST /student/payments/{enrollment}/checkout | Empty input. Reconcile, resume or stage one provider order at the immutable fee. Existing provider order IDs and idempotency keys are reused after ambiguity. |
| POST /student/payments/{enrollment}/reconcile | Order ID must belong to the signed-in candidate's enrolment. Retrieve provider evidence and apply the common transition. |
| POST /student/payments/{enrollment}/mock-checkout | Local-only. Candidate ownership, CSRF and an independent synthetic control token. Submit order ID, stable synthetic attempt ID and scenario. |
| GET /student/payments/receipts/{receipt} | Private, uncached PDF for the owner. |
| GET, PUT /admin/programmes/{programme}/payment-fees | Read version history or append an auditable fee version. PUT requires INR integer paise and explicit active flag. |
| GET /admin/payments | Search selected enrolments by name or enrolment ID, programme, cohort, status and UTC selection dates. Order by selection time then ID. Pages contain at most 50 results. |
| GET /admin/payments/stats, /admin/payments/exceptions, /admin/payments/{enrollment} | Aggregate PostgreSQL financial figures, open exceptions and restricted payment detail. |
| POST /admin/payments/{enrollment}/activate | Snapshot active fee and configured duration and activate the existing reservation. Repeated activation returns the original obligation. |
| POST /admin/payments/{enrollment}/reconcile | Order ID and an explicit reason. Query Cashfree or the local provider and audit requested and completed reconciliation. |
| GET /admin/payments/receipts/{receipt} | Private administrative PDF download. |
| POST /admin/payments/{enrollment}/refunds | Record a reasoned request against verified INR payment. Serialize balance allocation against the original attempt. |
| POST /admin/payments/refunds/{refund}/approve, /execute | Separate approved and processing states. Enabled only for an explicitly configured full-refund synthetic policy. |
| POST /admin/payments/refunds/{refund}/mock-outcome | Local-only synthetic status event with a separate test control token. |
| POST /webhooks/payments/cashfree | Cashfree-only registration. Verify raw-body signature and timestamp, persist dedupe fingerprint, reconcile against provider read APIs. Acknowledge processed or previously processed events. |

Use the standard JSON error envelope. Missing or foreign records return 404. Validation returns 400. Unavailable/expired windows, pending verification, already collected, invalid transitions, missing refund policy and exhausted balance return 409 with distinct machine codes. Provider retrieval failures return 503. Signature failure returns 401 and the webhook body is limited to 128 KiB. Monetary totals in /stats are exact paise strings. Gross collection includes verified INR transactions, including any duplicate charge requiring review. Admission-applied count is distinct. Settlement accounting remains outside A4.
