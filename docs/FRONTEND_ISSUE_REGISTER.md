# Frontend Issue Register — PMRG Solution Platform

**Phase:** 0.1 — Backend Scope Alignment  
**Policy:** All 18 previously identified frontend issues (`FE-01` through `FE-18`) are preserved without deletion or premature resolution. Because the assigned engineering scope is **backend-only**, frontend code fixes are **out of scope** and tracked here for the separate frontend team and for backend-side defensive enforcement.  
**Last Updated:** 2026-12-04  

---

## 1. Classification & Status Legend

- **Ownership Categories:** `BACKEND` | `FRONTEND` | `SHARED` | `BUSINESS/LEGAL` | `INFRASTRUCTURE`
- **Status Values:**
  - `OPEN`
  - `BACKEND_ACTION_PENDING`
  - `FRONTEND_ACTION_PENDING`
  - `BLOCKED_BY_BUSINESS_DECISION`
  - `BACKEND_RESOLVED_FRONTEND_PENDING`
  - `VERIFIED_RESOLVED` *(Never assigned without supporting evidence)*

---

## 2. Issue Summary Matrix

| Issue ID | Title | Severity | Ownership | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| **FE-01** | Broken Desktop Search Routes | High | `FRONTEND` | `FRONTEND_ACTION_PENDING` |
| **FE-02** | Mobile Search Ignores Query | High | `FRONTEND` | `FRONTEND_ACTION_PENDING` |
| **FE-03** | Incorrect Company-Email Filter | High | `SHARED` | `VERIFIED_RESOLVED` *(Server-side `/admin/students` filters wired in Sprint A2.1)* |
| **FE-04** | Shared Stipend State Across Students | High | `SHARED` | `BACKEND_ACTION_PENDING` |
| **FE-05** | Nonpersistent Admin Student Records | High | `SHARED` | `VERIFIED_RESOLVED` *(Replaced `INITIAL_SAMPLE_STUDENTS` with live `/admin/students` API in Sprint A2.1)* |
| **FE-06** | Inconsistent Programme Config | High | `SHARED` | `VERIFIED_RESOLVED` *(Live `/public/programme` & `/admin/programmes|cohorts|tracks` wired in Sprint A2.1)* |
| **FE-07** | Hardcoded Fees & Cutoffs | High | `SHARED` | `BLOCKED_BY_BUSINESS_DECISION` |
| **FE-08** | Static Track Labels | Medium | `SHARED` | `VERIFIED_RESOLVED` *(Live programme/track DTOs wired in Sprint A2.1)* |
| **FE-09** | Incorrect Slot Duration Labels | Medium | `SHARED` | `BACKEND_ACTION_PENDING` |
| **FE-10** | Incorrect Installment Status Labels | Medium | `SHARED` | `BACKEND_ACTION_PENDING` |
| **FE-11** | Profile & Form Synchronization Defects | Medium | `SHARED` | `VERIFIED_RESOLVED` *(Replaced Base64 `localStorage` resume with 2-phase `/files/*` + `/student/profile` in Sprint A2.1)* |
| **FE-12** | Contact Query Parameters Ignored | Medium | `SHARED` | `BACKEND_ACTION_PENDING` |
| **FE-13** | Nonfunctional Newsletter Submission | Medium | `SHARED` | `BACKEND_ACTION_PENDING` |
| **FE-14** | Privacy Policy Placeholders | High (Legal) | `BUSINESS/LEGAL` | `BLOCKED_BY_BUSINESS_DECISION` |
| **FE-15** | Incorrect Thank-You Page | Medium | `FRONTEND` | `FRONTEND_ACTION_PENDING` |
| **FE-16** | Sitemap & Robots Configuration | Medium | `FRONTEND` | `FRONTEND_ACTION_PENDING` |
| **FE-17** | Unused Components & Oversized Assets | Low/Perf | `FRONTEND` | `FRONTEND_ACTION_PENDING` |
| **FE-18** | Security-Breaking Portal Controls | **Critical** | `SHARED` | `BACKEND_RESOLVED_FRONTEND_PENDING` *(Demo logins, `"Simulate Selection"`, and `localStorage` auth removed in Sprint A2.1; `BIZ-05`/Sprint A3–A4 portal stages remain gated)* |

---

## 3. Detailed Issue Register (`FE-01` – `FE-18`)

### FE-01 — Broken Desktop Search Routes
- **Issue ID:** `FE-01`
- **Title:** Broken Desktop Search Routes
- **Severity:** High
- **Affected File Paths & Code References:** `src/components/layout/NavSearch.tsx:28-30`, `src/lib/constants.ts:299-636`
- **Observed Behaviour:** Desktop search suggests `PRODUCTS` items linking to `/solutions/${slug}` where 7 of 8 slugs (`governance-layer`, `sprint-planning`, `data-center`, `customer-lifecycle`, `smart-campus`, `incubation-center`, `industry-internship`) return 404.
- **Root Cause:** `PRODUCTS` catalog slugs in `src/lib/constants.ts` do not correspond to existing Next.js App Router pages.
- **Security or Business Impact:** Broken navigation, poor user experience, and SEO crawl errors on corporate site.
- **Recommended Fix:** Map desktop search index directly to valid App Router routes and `TECHNICAL_TRACKS`.
- **Ownership Category:** `FRONTEND`
- **Required Backend Changes:** None.
- **Required Frontend Changes:** Update `NavSearch.tsx` search index and route mapping.
- **Dependencies:** None.
- **Acceptance Criteria:** Every search result in desktop search navigates to a valid `200 OK` route.
- **Current Status:** `FRONTEND_ACTION_PENDING`

---

### FE-02 — Mobile Search Ignores Query
- **Issue ID:** `FE-02`
- **Title:** Mobile Search Ignores Query
- **Severity:** High
- **Affected File Paths & Code References:** `src/components/layout/MobileNav.tsx:49-58, 112-116`
- **Observed Behaviour:** Submitting the mobile search input always pushes `/insights` regardless of `searchQuery`.
- **Root Cause:** Hardcoded router navigation to `/insights` instead of filtering/routing against a search index.
- **Security or Business Impact:** Mobile visitors cannot search corporate solutions, platforms, or internship pages.
- **Recommended Fix:** Reuse shared search index from `NavSearch` and render live results or route to the best matching page.
- **Ownership Category:** `FRONTEND`
- **Required Backend Changes:** None.
- **Required Frontend Changes:** Implement live search results / query-based routing in `MobileNav.tsx`.
- **Dependencies:** `FE-01` (shared search index).
- **Acceptance Criteria:** Mobile search filters and navigates based on the user's entered query.
- **Current Status:** `FRONTEND_ACTION_PENDING`

---

### FE-03 — Incorrect Company-Email Filter
- **Issue ID:** `FE-03`
- **Title:** Incorrect Company-Email Filter
- **Severity:** High
- **Affected File Paths & Code References:** `src/app/admin/page.tsx:200-201`
- **Observed Behaviour:** The `awaiting-email` filter checks `!(s.isActiveUser && user?.companyEmail)` instead of `!s.companyEmail`, wrongly displaying already-provisioned students (e.g., Sneha Kulkarni) under "Needs Company Email".
- **Root Cause:** Client-side filter condition mixes active `auth-context` user state with student list items.
- **Security or Business Impact:** Admins may misidentify onboarding status and re-provision or overlook company emails.
- **Recommended Fix:** Replace client-side filtering with server-filtered API query (`GET /api/v1/admin/students?onboarding_stage=paid_awaiting_email`).
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `GET /api/v1/admin/students` with `onboarding_stage` filtering and `email_provisioning_jobs` state machine (Phase 4).
- **Required Frontend Changes:** Wire admin filter tabs to `GET /api/v1/admin/students?onboarding_stage=...`.
- **Dependencies:** Phase 4 backend APIs.
- **Acceptance Criteria:** "Needs Company Email" tab returns only students in `paid_awaiting_email` stage without an active provisioned company email.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-04 — Shared Stipend State Across Students
- **Issue ID:** `FE-04`
- **Title:** Shared Stipend State Across Students
- **Severity:** High
- **Affected File Paths & Code References:** `src/app/admin/page.tsx:222-226, 847-877`, `src/app/(portal)/payments/page.tsx:16-20`
- **Observed Behaviour:** `stipendPaidMap` is a single React `useState` map shared across all students in the admin view and disconnected from the student portal.
- **Root Cause:** Prototype state stored in component memory keyed only by month rather than per-enrollment persistence.
- **Security or Business Impact:** Marking one student's stipend paid corrupts displayed stipend state for all other students; no audit trail or eligibility enforcement.
- **Recommended Fix:** Replace with per-enrollment `pmrg.stipend_payouts` records via backend APIs.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `stipend_payouts` schema, eligibility gates, and `/api/v1/admin/stipends` + `/api/v1/student/payments` endpoints (Phase 6).
- **Required Frontend Changes:** Replace `stipendPaidMap` with per-student API reads/mutations.
- **Dependencies:** Phase 6 backend APIs; `BIZ-11` (TDS/KYC & Installment 2 prerequisite).
- **Acceptance Criteria:** Each student's Months 4–6 stipend status is independently persisted, audited, and reflected accurately in both Admin and Student portals.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-05 — Nonpersistent Admin Student Records
- **Issue ID:** `FE-05`
- **Title:** Nonpersistent Admin Student Records
- **Severity:** High
- **Affected File Paths & Code References:** `src/app/admin/page.tsx:58-125, 326-364, 533-547`
- **Observed Behaviour:** `INITIAL_SAMPLE_STUDENTS` / `sampleList` resides in ephemeral React `useState`; creating, editing, or deleting student records resets on page reload.
- **Root Cause:** No backend persistence layer exists in Phase 0.
- **Security or Business Impact:** Operational data loss; admins cannot manage real applicants or cohorts.
- **Recommended Fix:** Replace in-memory `sampleList` with PostgreSQL-backed `/api/v1/admin/students` CRUD.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `GET/POST/PATCH /api/v1/admin/students` and related onboarding/evaluation endpoints (Phase 4).
- **Required Frontend Changes:** Remove hardcoded `INITIAL_SAMPLE_STUDENTS` and integrate `/api/v1/admin/students`.
- **Dependencies:** Phase 4 backend APIs.
- **Acceptance Criteria:** Student records persist in PostgreSQL across sessions and reloads with server-side pagination and RBAC.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-06 — Inconsistent Programme Config
- **Issue ID:** `FE-06`
- **Title:** Inconsistent Programme Config
- **Severity:** High
- **Affected File Paths & Code References:** `src/lib/auth-context.tsx:276, 298-310`, `src/app/internship/page.tsx:126`, `src/components/internship/InternshipClientSections.tsx:48-319`
- **Observed Behaviour:** `registerWithSlot` hardcodes `"2026 Open Cohort"` and `₹4,000` / `₹12,000`, ignores `registrationOpen` and `maxSeats`, and landing cards hardcode values instead of reading live cohort config.
- **Root Cause:** Static frontend constants used instead of a server-authoritative cohort configuration endpoint.
- **Security or Business Impact:** Registration cannot be closed or capped at `max_seats`; marketing pages can drift from actual cohort pricing/status.
- **Recommended Fix:** Serve active cohort, tracks, fees, and `registration_open` from `GET /api/v1/public/programme` and enforce `registration_open` / `max_seats` server-side on `POST /api/v1/auth/register`.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `cohorts`/`tracks`/`programme_faqs` tables, `GET /api/v1/public/programme`, and server-side cohort enforcement (Phase 3).
- **Required Frontend Changes:** Fetch cohort configuration from `/api/v1/public/programme` instead of hardcoding.
- **Dependencies:** Phase 3 backend APIs; `BIZ-02`, `BIZ-03`.
- **Acceptance Criteria:** Cohort open/closed state, seat rules, and track listings reflect database state and are enforced by the backend.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-07 — Hardcoded Fees & Cutoffs
- **Issue ID:** `FE-07`
- **Title:** Hardcoded Fees & Cutoffs
- **Severity:** High
- **Affected File Paths & Code References:** `src/app/(portal)/payments/page.tsx:33,128,160-161`, `src/app/(portal)/performance/page.tsx:35,50,130,149`, `src/app/(portal)/dashboard/page.tsx:331,386,397,406-407,424`, `src/app/(auth)/register/page.tsx:531`
- **Observed Behaviour:** Rupee amounts (`₹12,000`), PPO cutoffs (`70/100`, `85%`), and unused `couponCode`/`couponDiscountPercent` are hardcoded in UI components; `admin/settings` does not enforce `totalWeight === 100`.
- **Root Cause:** Absence of backend pricing engine, immutable pricing snapshots, and versioned evaluation rubrics.
- **Security or Business Impact:** Client-side financial/evaluation drift; coupons nonfunctional; invalid rubric weights could corrupt scoring.
- **Recommended Fix:** Backend computes all pricing in integer paise (`pricing_snapshots`), enforces rubric `total_weight = 100`, and returns cohort cutoffs in DTOs.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `finance` pricing/coupon engine (Phase 5) and versioned `rubric_versions` with `total_weight = 100` constraint (Phase 6).
- **Required Frontend Changes:** Render server-computed pricing snapshots, coupon quotes, and rubric cutoffs from API responses; add client-side `totalWeight === 100` UX validation in `admin/settings`.
- **Dependencies:** Phases 5 & 6 backend APIs; `BIZ-05`, `BIZ-06`, `BIZ-08`.
- **Acceptance Criteria:** Zero hardcoded financial amounts or evaluation cutoffs in frontend; server rejects invalid rubric weights and unapproved coupons.
- **Current Status:** `BLOCKED_BY_BUSINESS_DECISION` *(Commercial fee/GST/coupon rules pending `BIZ-05`, `BIZ-06`)*

---

### FE-08 — Static Track Labels
- **Issue ID:** `FE-08`
- **Title:** Static Track Labels
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/(portal)/layout.tsx:70-72`, `src/app/(portal)/dashboard/page.tsx:38-41`, `src/app/(portal)/profile/page.tsx:34-37`, `src/components/internship/InternIDCard3D.tsx:18-21`, `src/app/(auth)/register/page.tsx:72`
- **Observed Behaviour:** Track slugs are mapped via static `TECHNICAL_TRACKS` arrays across multiple components instead of dynamic API data.
- **Root Cause:** Tracks are not yet fetched from `pmrg.tracks`.
- **Security or Business Impact:** Adding, renaming, or disabling tracks in Admin causes mismatched labels across portal/ID card.
- **Recommended Fix:** Serve track metadata (`slug`, `name`, `is_active`) from `/api/v1/public/programme` and admin track endpoints.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `pmrg.tracks` CRUD and public listing (Phase 3).
- **Required Frontend Changes:** Replace static `TECHNICAL_TRACKS` lookups with API-provided track metadata.
- **Dependencies:** Phase 3 backend APIs.
- **Acceptance Criteria:** Track names and active status update dynamically across all portal and registration views from backend data.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-09 — Incorrect Slot Duration Labels
- **Issue ID:** `FE-09`
- **Title:** Incorrect Slot Duration Labels
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/components/internship/SlotPicker3D.tsx:49,177`, `src/app/admin/slots/page.tsx:113-117`, `src/app/(portal)/dashboard/page.tsx:126,297`, `src/app/admin/page.tsx:584,591`, `src/app/(auth)/register/page.tsx:126`
- **Observed Behaviour:** UI hardcodes `"1-Hour"` / `"1 hr"` labels even when slot duration is configured differently, and does not recalculate end times when slot length changes.
- **Root Cause:** Slot duration is not driven by `interview_slots.duration_minutes` / `starts_at` / `ends_at`.
- **Security or Business Impact:** Students and admins see inaccurate interview duration and end times.
- **Recommended Fix:** Backend stores and returns `starts_at`, `ends_at`, and `duration_minutes` on every slot/booking DTO; frontend renders `{slot.duration_minutes} min`.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `interview_days`, `interview_slots` (`duration_minutes`, `starts_at`, `ends_at`), and slot APIs (Phase 3).
- **Required Frontend Changes:** Render dynamic `duration_minutes` and `starts_at`/`ends_at` from API DTOs.
- **Dependencies:** Phase 3 backend APIs; `BIZ-04`.
- **Acceptance Criteria:** Changing slot duration (`30`/`45`/`60` min) accurately updates slot times and labels everywhere.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-10 — Incorrect Installment Status Labels
- **Issue ID:** `FE-10`
- **Title:** Incorrect Installment Status Labels
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/(portal)/payments/page.tsx:66`, `src/lib/auth-context.tsx:300`
- **Observed Behaviour:** `isDue ? "Due Now (Month 2)"` displays `"Month 2"` even for Installment 1 (`m1-3`); `registerWithSlot` prematurely sets `m1-3` status to `"due"` upon registration before selection.
- **Root Cause:** Hardcoded UI label string and premature client-side status initialization (`CONTRA-01`, `CONTRA-03`).
- **Security or Business Impact:** Confuses applicants into thinking payment is due before selection or mislabels Installment 1 as Month 2.
- **Recommended Fix:** Backend keeps Installment 1 as `upcoming` until `onboarding_stage = 'selected'`, and provides `installment_code`, `status`, `due_at`, and `due_label` in DTOs.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement onboarding-driven installment state transitions and `due_label` calculation (Phases 4 & 5).
- **Required Frontend Changes:** Render backend `status` and `due_label` instead of hardcoded `"Due Now (Month 2)"`.
- **Dependencies:** Phases 4 & 5 backend APIs; `BIZ-07`.
- **Acceptance Criteria:** Installment 1 remains `upcoming` until selection and displays accurate due labels.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-11 — Profile & Form Synchronization Defects
- **Issue ID:** `FE-11`
- **Title:** Profile & Form Synchronization Defects
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/(portal)/profile/page.tsx:16-31, 83-97`, `src/app/(auth)/register/page.tsx:106-121`, `src/app/admin/page.tsx:242`
- **Observed Behaviour:** `useState(user?.field)` never syncs after hydration/external updates; files > 2 MB silently drop `resumeDataUrl` while retaining filename; `FileReader` race condition occurs on immediate submit.
- **Root Cause:** Unsynchronized local React state and client-side Base64 `FileReader` encoding in `localStorage`.
- **Security or Business Impact:** Silent data loss on resume uploads > 2 MB; stale profile edits; unscanned Base64 files (`SEC-06`).
- **Recommended Fix:** Backend provides 2-phase Supabase Private Storage signed upload (`upload-init` -> `complete`) with ClamAV scanning; frontend adopts controlled query cache and 2-phase upload flow.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `documents` module (`upload-init`, `complete`, ClamAV scan worker, `download-url`) and `/profile` APIs (Phases 3 & 4).
- **Required Frontend Changes:** Replace `FileReader` Base64 encoding with 2-phase signed upload and sync form state with fetched API data.
- **Dependencies:** Phases 3 & 4 backend APIs.
- **Acceptance Criteria:** Files up to backend size limit upload reliably to private storage, pass ClamAV scanning, and profile state stays synchronized.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-12 — Contact Query Parameters Ignored
- **Issue ID:** `FE-12`
- **Title:** Contact Query Parameters Ignored
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/contact/ContactForm.tsx:16, 129-146`, `src/app/contact/page.tsx`
- **Observed Behaviour:** 20+ links pass `/contact?type=demo|privacy|legal|education|enterprise|telecom|erp|pipeline|assessment|fit-assessment|capability-map`, yet `ContactForm` never reads `useSearchParams()`. Also submits to external Web3Forms using a hardcoded client access key (`SEC-05`).
- **Root Cause:** Missing query parameter initialization and missing backend contact endpoint.
- **Security or Business Impact:** Poor UX (pre-selected inquiry type lost); PII sent directly to third-party Web3Forms without PMRG consent ledger or server validation.
- **Recommended Fix:** Backend provides `POST /api/v1/public/contact` with rate limiting, validation, `consent_records` logging, and outbox email; frontend reads `type` query param and posts to `/api/v1/public/contact`.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `POST /api/v1/public/contact` + outbox email notification (Phase 3).
- **Required Frontend Changes:** Read `useSearchParams()` in `ContactForm.tsx`, remove hardcoded Web3Forms key, and submit to `POST /api/v1/public/contact`.
- **Dependencies:** Phase 3 backend APIs.
- **Acceptance Criteria:** `/contact?type=...` pre-selects the matching service and submits securely through PMRG backend.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-13 — Nonfunctional Newsletter Submission
- **Issue ID:** `FE-13`
- **Title:** Nonfunctional Newsletter Submission
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/components/layout/Footer.tsx:59-79`
- **Observed Behaviour:** Newsletter form calls `e.preventDefault()` with no validation, no API request, and no user confirmation state.
- **Root Cause:** Stubbed form handler without backend endpoint.
- **Security or Business Impact:** Lost marketing leads and silent failure for visitors.
- **Recommended Fix:** Implement `POST /api/v1/public/newsletter` in backend; wire `Footer.tsx` with inline validation and confirmation state.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Implement `POST /api/v1/public/newsletter` with PostgreSQL persistence and consent record (Phase 3).
- **Required Frontend Changes:** Wire `Footer.tsx` to `POST /api/v1/public/newsletter` with validation and feedback.
- **Dependencies:** Phase 3 backend APIs.
- **Acceptance Criteria:** Valid email submissions persist in `pmrg.newsletter_subscribers` and display confirmation to the user.
- **Current Status:** `BACKEND_ACTION_PENDING`

---

### FE-14 — Privacy Policy Placeholders
- **Issue ID:** `FE-14`
- **Title:** Privacy Policy Placeholders
- **Severity:** High (Legal)
- **Affected File Paths & Code References:** `src/app/privacy-policy/page.tsx:93`, `src/app/terms/page.tsx:133`
- **Observed Behaviour:** Displays literal placeholder text `"Required officer details must be inserted before publication"` (`SEC-08`) and lacks a working DPDP rights/erasure request flow.
- **Root Cause:** Unresolved legal/stakeholder decision (`BIZ-13`) and missing frontend copy update.
- **Security or Business Impact:** Non-compliance with India's DPDP Act 2023 notice requirements.
- **Recommended Fix:** Stakeholder names DPDP Grievance Officer and retention periods (`BIZ-13`); backend provides `privacy_requests` APIs (Phase 2); frontend publishes officer details and links to DPDP request workflow.
- **Ownership Category:** `BUSINESS/LEGAL` *(with `SHARED` implementation once `BIZ-13` is resolved)*
- **Required Backend Changes:** Implement `consent_records` and `privacy_requests` endpoints (Phase 2).
- **Required Frontend Changes:** Update `/privacy-policy` and `/terms` with named Grievance Officer, Last Updated date, and DPDP request UI.
- **Dependencies:** `BIZ-13` stakeholder sign-off.
- **Acceptance Criteria:** Zero placeholder legal text; named Grievance Officer published; DPDP request submission works end-to-end.
- **Current Status:** `BLOCKED_BY_BUSINESS_DECISION`

---

### FE-15 — Incorrect Thank-You Page
- **Issue ID:** `FE-15`
- **Title:** Incorrect Thank-You Page
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/thank-you/page.tsx:2-17`
- **Observed Behaviour:** `/thank-you` renders `<ComingSoon pageTitle="Thank You">`, displaying `"Coming Soon"` and `"Under Construction"` after form submissions.
- **Root Cause:** Placeholder component left in place.
- **Security or Business Impact:** Confuses users who just submitted an inquiry.
- **Recommended Fix:** Build a dedicated Thank-You confirmation component in `src/app/thank-you/page.tsx`.
- **Ownership Category:** `FRONTEND`
- **Required Backend Changes:** None.
- **Required Frontend Changes:** Replace `<ComingSoon>` with a proper confirmation page.
- **Dependencies:** None.
- **Acceptance Criteria:** `/thank-you` renders a clear confirmation message and navigation links.
- **Current Status:** `FRONTEND_ACTION_PENDING`

---

### FE-16 — Sitemap & Robots Configuration
- **Issue ID:** `FE-16`
- **Title:** Sitemap & Robots Configuration
- **Severity:** Medium
- **Affected File Paths & Code References:** `src/app/sitemap.ts:4-29`, `src/app/robots.ts:10-15`, `src/app/llms.txt/route.ts`
- **Observed Behaviour:** `sitemap.ts` omits `/internship`, `/company/our-team`, `/privacy-policy`, and `/terms`; `robots.ts` does not disallow portal/admin/auth routes (`/admin`, `/dashboard`, `/profile`, `/performance`, `/payments`, `/verify-email`, `/forgot-password`); `robots.ts` blocks AI crawlers (`GPTBot`, `CCBot`, `Google-Extended`) while `/llms.txt` invites LLM discovery (`CONTRA-06`).
- **Root Cause:** Incomplete SEO/crawler configuration.
- **Security or Business Impact:** Private portal URLs could be indexed; public internship/legal pages under-indexed; conflicting AI crawler policy.
- **Recommended Fix:** Update `sitemap.ts`, `robots.ts`, and align AI crawler policy with `llms.txt`.
- **Ownership Category:** `FRONTEND`
- **Required Backend Changes:** None.
- **Required Frontend Changes:** Update `src/app/sitemap.ts`, `src/app/robots.ts`, and `src/app/llms.txt/route.ts`.
- **Dependencies:** Marketing/SEO policy confirmation for `CONTRA-06`.
- **Acceptance Criteria:** Sitemap includes all public routes; `robots.ts` disallows all portal/admin/auth routes; crawler policy is consistent.
- **Current Status:** `FRONTEND_ACTION_PENDING`

---

### FE-17 — Unused Components & Oversized Assets
- **Issue ID:** `FE-17`
- **Title:** Unused Components & Oversized Assets
- **Severity:** Low/Perf
- **Affected File Paths & Code References:** Unused: `src/components/demobuttons.tsx`, `IndustriesSection.tsx`, `ServicesGrid.tsx`, `StatsCounter.tsx`, `TeamCardGrid.tsx`, inline `WhatsAppIcon` (`MobileNav.tsx:22-28`). Assets: `public/team/Dhurjoti Ghosh-Web Developer.png` (7.16 MB), `Employees/` dir (~14.4 MB unreferenced), `public/intro.mp4` (1.92 MB unreferenced), `public/logos/logo.png` (475 KB unreferenced).
- **Observed Behaviour:** Dead components and multi-megabyte unreferenced/unoptimized media files bloat repository and page load sizes.
- **Root Cause:** Uncleaned prototype assets and components.
- **Security or Business Impact:** Slow page loads, wasted bandwidth, and unnecessary bundle maintenance.
- **Recommended Fix:** Remove verified dead components, optimize `Dhurjoti Ghosh-Web Developer.png` (<150 KB WebP/AVIF), and remove/archive unused `Employees/` and `intro.mp4` assets.
- **Ownership Category:** `FRONTEND`
- **Required Backend Changes:** None.
- **Required Frontend Changes:** Dead code and asset cleanup in `src/` and `public/`.
- **Dependencies:** None.
- **Acceptance Criteria:** Unused components/assets removed and team image optimized.
- **Current Status:** `FRONTEND_ACTION_PENDING`

---

### FE-18 — Security-Breaking Portal Controls (CRITICAL)
- **Issue ID:** `FE-18`
- **Title:** Security-Breaking Portal Controls (Auth Bypass, Simulated Selection & Unauthorized Milestone Actions)
- **Severity:** **Critical**
- **Affected File Paths & Code References:** `src/lib/auth-context.tsx:228-262`, `src/app/(portal)/dashboard/page.tsx:146-153, 442-473` (plus `src/components/internship/PaymentCheckoutModal.tsx:41-55` for simulated payment bypass `SEC-03` and `src/app/(auth)/verify-email/page.tsx:25-29` for `SEC-04`)
- **Observed Behaviour:**
  1. `auth-context.tsx` grants Admin UI access if any login email contains `"admin"`, exposes `loginDemo()` / `loginAdminDemo()` bypasses, and trusts `localStorage` keys (`pmrg_intern_portal_v2`, `pmrg_user_role_v1`) as role/session authority (`SEC-01`).
  2. Student dashboard exposes a `"Simulate Selection"` button calling `markInteractionCompleted()` (`dashboard/page.tsx:146-153`) and clickable milestone buttons letting students mark their own milestones `"completed"` (`dashboard/page.tsx:442-473`) (`SEC-02`).
  3. `PaymentCheckoutModal.tsx` fabricates `PAY_PMRG_*` IDs client-side without server verification (`SEC-03`).
- **Root Cause:** Prototype client-side state machine and demo shortcuts shipped without server-side authentication, RBAC, or state transition enforcement.
- **Security or Business Impact:** Complete authentication bypass, privilege escalation to Admin, self-promotion to `selected` / `onboarded`, unauthorized milestone completion, and fraudulent payment confirmation.
- **Recommended Fix:**
  - **Backend (Mandatory Independent Defense):** Implement Supabase Auth JWKS validation, `HttpOnly` cookie BFF sessions, DB-backed RBAC (`user_roles`), `aal2` MFA for privileged roles, and strict server-side state machine & role guards on selection (`/api/v1/admin/students/{id}/decision`), milestone verification (`/api/v1/staff/enrollments/{id}/milestones/{milestoneId}`), and payment webhooks (`/api/v1/webhooks/payments/{provider}`). **The backend must independently reject all unauthorized access and invalid state transitions regardless of frontend behaviour.**
  - **Frontend (Separate Team):** Remove `"Simulate Selection"`, student milestone self-completion toggles, `Demo Admin` / `Demo Intern` bypasses in production builds, `PaymentCheckoutModal` client simulation, and all `localStorage` role/domain authority.
- **Ownership Category:** `SHARED`
- **Required Backend Changes:** Phases 2, 4, 5, and 6 server-side auth, RBAC, MFA, state machines, and webhook verification.
- **Required Frontend Changes:** Remove all bypass controls and `localStorage` authority in `src/lib/auth-context.tsx`, `dashboard/page.tsx`, and `PaymentCheckoutModal.tsx`.
- **Dependencies:** Phases 2, 4, 5, 6 backend APIs.
- **Acceptance Criteria:**
  1. Backend rejects unauthenticated, `aal1` admin/staff, student-role selection/milestone/payment-confirm requests with `401`/`403` in RBAC & state-machine integration tests. *(Phase 2 auth/RBAC/MFA/CSRF protections implemented and verified locally; Phases 4–6 state machines pending; frontend remains `FRONTEND_ACTION_PENDING` and `FE-18` remains open.)*
  2. Frontend contains zero demo auth bypasses, zero `"Simulate Selection"`, zero student milestone mutations, and zero `localStorage` role authority.
- **Current Status:** `BACKEND_ACTION_PENDING`


## Sprint A4 verification addendum

FE-01–FE-18 ownership and unresolved entries remain in effect. The admission payment placeholders on the candidate and admin portals are replaced by scoped A4 integration. The A3 production dependency audit initially reported two package findings. The PostCSS 8.5.34 same-major pin removed the high package finding and kept Next.js 14.2.35 in place. The unsupported Next.js 14.x branch retains a critical aggregate finding and individual high advisories. A major migration and public regression tests require approval before deployment. Corporate contact source remains subject to the existing generic-api-key finding for WEB3FORMS_ACCESS_KEY. See the [A4 report](SPRINT_A4_COMPLETION_REPORT.md) for advisory evidence.

The A4 fee-setting browser check found that the existing settings page called the programme-scoped tracks endpoint without its required programme ID. This failed the entire settings load. The scoped settings integration now passes the programme ID and renders fee configuration even if a track lookup fails.
