# Business Requirements Document (BRD) — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
**Status:** Draft for Stakeholder Sign-Off (No Production Code Implemented)  
**Last Updated:** 2026-12-04  

---

## 1. Executive Summary & Platform Scope

The **PMRG Solution Platform** unifies PMRG Solution LLP's public corporate presence (`www.pmrgsolution.com`) with an operational platform powering PMRG's **6-Month Hybrid Industry Internship & Pre-Placement Offer (PPO) Programme**.

The platform comprises nine functional domains:

1. **Corporate & Marketing Website** — Solutions, Platforms, Industries, Success Stories, Partnerships, Insights, Careers, Team, Legal pages, and Enquiry/Newsletter capture.
2. **Six-Month Internship Programme** — Programme catalog, cohorts, technical tracks, curriculum milestones, rubric criteria, and FAQs.
3. **Student Registration & Authentication** — Account creation, email verification, password recovery, dual-email login (personal + provisioned `@pmrgsolution.com`), and role-based access (`student`, `mentor`, `hr`, `admin`).
4. **Interview / Interaction Scheduling** — Admin-configured interview days/slots, capacity-aware slot booking, rescheduling, cancellation, no-show handling, and meeting link delivery.
5. **Student Onboarding & Enrollment** — Selection/rejection decisions, Installment 1 gating, company email provisioning, and portal unlocking.
6. **Student Portal** — Dashboard, onboarding tracker, profile/payout management, attendance/weekly work logs, evaluation scorecard, appeals, payments, receipts, stipends, and credentials.
7. **Admin & Staff Panel** — Cohort/track/rubric/FAQ configuration, slot administration, student lifecycle management, evaluation scoring, appeals, stipend approvals, refunds, and DPDP privacy/audit review.
8. **Payments, Refunds & Stipends** — Server-authoritative fee calculation in integer paise (`INR`), coupons, GST handling, gateway checkout/webhooks, invoices, partial/full refunds, and Months 4–6 merit stipends.
9. **Attendance, Performance, Evaluations & Programme Completion** — Attendance tracking, weekly work logs, versioned 100-point Month-3 evaluations, PPO vs Improvement/OJT pathway assignment, completion certificates, and PPO full-time offer letters.

**Non-Negotiable Constraint:** The existing Next.js 14 frontend (`src/`) must be preserved as the presentation layer; backend business logic will be built as a Go modular monolith under `/api/v1` backed by PostgreSQL (Supabase PostgreSQL in hosted environments, Docker PostgreSQL locally).

---

## 2. Observed Baseline vs. Target State

| Area | Verified Repository Baseline (`src/`) | Target Platform Requirement |
| :--- | :--- | :--- |
| **Auth & Roles** | Client-side `localStorage` (`pmrg_intern_portal_v2`, `pmrg_user_role_v1`); typing any email with `"admin"` grants admin access; Demo buttons bypass login (`src/lib/auth-context.tsx`). | Supabase Auth identity + Go backend verification via JWKS + `HttpOnly` session cookies + PostgreSQL RBAC (`student`, `mentor`, `hr`, `admin`) + mandatory MFA (`aal2`) for privileged roles. |
| **Dual-Email Login** | `login()` overwrites state with `DEMO_PROFILE` unless matching single `localStorage` user (`src/lib/auth-context.tsx:235-251`). | Single user account linked to both personal email and provisioned `@pmrgsolution.com` email with global uniqueness across both email types. |
| **Student Data & Admin CRUD** | Hardcoded 2-row `INITIAL_SAMPLE_STUDENTS` in React `useState`; manual adds/edits/deletes reset on refresh (`src/app/admin/page.tsx:58-125`). | Persistent PostgreSQL `enrollments` and `student_profiles` with server-side pagination, filtering, and RBAC ownership enforcement. |
| **Onboarding Security** | Student dashboard exposes a `"Simulate Selection"` button (`dashboard/page.tsx:152`) and clickable milestone completion toggles (`dashboard/page.tsx:446`). | Selection, rejection, milestone verification, and evaluation scoring strictly restricted to Admin/Staff APIs. |
| **Resume Upload** | Files <= 2 MB stored as Base64 data URLs in `localStorage`; files > 2 MB silently drop bytes while retaining filename (`register/page.tsx:111-119`, `profile/page.tsx:87-95`). | Private Supabase Storage buckets with signed upload initiation, MIME/size/magic-byte validation, ClamAV quarantine scanning, and short-lived signed download URLs. |
| **Payments & Stipends** | Simulated checkout modal (`PaymentCheckoutModal.tsx`), hardcoded `₹12,000`, unused coupons, shared `stipendPaidMap` across all admin students (`admin/page.tsx:222`). | Integer paise (`BIGINT`/`int64`), immutable pricing snapshots, transactional coupon redemption, signed gateway webhooks, idempotency, bounded refunds, sequential FY invoices, per-student monthly stipend payouts. |
| **Corporate Forms** | `ContactForm.tsx` submits to external Web3Forms with hardcoded client key; `Footer.tsx` newsletter calls `e.preventDefault()` only. | Backend API endpoints `/api/v1/public/contact` and `/api/v1/public/newsletter` with PostgreSQL persistence, consent logging, and transactional outbox email delivery. |

---

## 3. Stakeholders & User Roles

| Role | Primary Responsibilities | MFA Requirement | Source Evidence |
| :--- | :--- | :--- | :--- |
| **Public Visitor** | Browses corporate pages, programme overview, open interview slots; submits contact/newsletter forms. | N/A (Anonymous) | Corporate pages, `/internship` |
| **Student / Applicant** | Registers, verifies email, uploads resume, books/reschedules interview slot, pays installments, logs weekly effort, views scorecard, submits appeals, downloads receipts/credentials. | Optional (Recommended) | `src/types/internship.ts`, `(portal)/*` |
| **Mentor** | Assigned to onboarded students; reviews weekly work logs, marks/verifies attendance & milestones, submits Month-3 rubric scores and Month 4–6 project reviews. | **Mandatory (`aal2`)** | Reconciled requirement (not yet in frontend `UserRole`) |
| **HR** | Conducts interaction/HR evaluations, manages selection/rejection, monitors appeals, approves stipend eligibility, issues PPO offers & completion certificates. | **Mandatory (`aal2`)** | Reconciled requirement (not yet in frontend `UserRole`) |
| **Admin** | Configures cohorts, pricing, coupons, rubric versions, tracks, FAQs, interview days/slots; provisions company emails; executes refunds & manual overrides; views audit logs & privacy requests. | **Mandatory (`aal2`)** | `src/app/admin/*` |

---

## 4. Reconciled Business Rules & Proposed Requirements

> [!IMPORTANT]
> **Commercial Model Notice:** The fee structure observed in the repository (`₹4,000/month`, two `₹12,000` installments, `₹12,000/month` Months 4–6 stipend, `₹3–4 LPA` indicative CTC) is a **proposed requirement** reflected in existing UI copy—NOT an independently verified commercial, tax, or legal sign-off.

### 4.1 Programme Configuration & Eligibility
- **Duration:** 6 months (`35–40 hrs/week` target effort, hybrid mode).
- **Eligibility:** Students across India (B.Tech, B.E., BCA, MCA, B.Sc/M.Sc CS/IT, or recent graduates per `internship-data.ts:240`).
- **Age & Safeguarding:** `terms/page.tsx:19` requires users to be >= 18 unless authorized by a responsible institution, while `privacy-policy/page.tsx:82` requires verifiable consent for under-18 educational participants (**Open Decision `BIZ-01`**).
- **Tracks:** 6 default technical tracks configured in `TECHNICAL_TRACKS`: `fullstack-web`, `backend-microservices`, `ai-ml-analytics`, `agentic-ai`, `mobile-dev`, `qa-automation`. Multi-track selection is supported in `/register` (**Open Decision `BIZ-02`** on max tracks).
- **Cohort Capacity:** Each cohort defines `registration_open` and `max_seats` (default `120`). Cohort capacity enforcement point requires stakeholder confirmation (**Open Decision `BIZ-03`**).

### 4.2 Interview Scheduling & Selection
- Admin configures interview days, slot duration (`30`, `45`, `60` min), and per-slot capacity.
- Atomic booking prevents double-booking under concurrency (`booked_count < capacity`).
- Rescheduling atomically releases the prior slot and claims the new slot in one database transaction.
- Interaction outcomes: `selected`, `rejected`, or `no_show`. Rejection closes the onboarding path cleanly (with optional re-application policy in **`BIZ-04`**).

### 4.3 Onboarding & Dual-Email Linkage
1. `registered_unverified` -> Student verifies personal email (`email_verified = true`).
2. `slot_booked` -> Student holds a confirmed interview slot; meeting link is provisioned and emailed.
3. `selected` -> Admin/HR marks interaction passed; **Installment 1 (`m1-3`) transitions from `upcoming` to `due`**.
4. `paid_awaiting_email` -> Installment 1 payment is verified/captured; asynchronous `email_provisioning_job` is queued for `@pmrgsolution.com` creation.
5. `onboarded` -> Company email is assigned and verified in `user_emails` (globally unique across all personal & company emails); full Student Portal (`profile`, `performance`, `milestones`, `work-logs`) unlocks.
6. `completed` / `withdrawn` / `suspended` -> Terminal or administrative states.

### 4.4 Financial Model (Proposed Defaults — Integer Paise)
- Monthly fee default: `400000` paise (`₹4,000.00`).
- Installment 1 (`m1-3`, Months 1–3): `1200000` paise (`₹12,000.00`), payable after selection.
- Installment 2 (`m4-6`, Months 4–6): `1200000` paise (`₹12,000.00`), due in `installment2_due_month` (configurable Month 2 or Month 3).
- Currency: `INR` exclusively (`int64` / `BIGINT` paise, round half-even / explicit floor rule for discount/tax calculations).
- Pricing is **strictly server-authoritative** via immutable `pricing_snapshots`.

### 4.5 Attendance, Evaluations, Pathways, Stipends & Completion
- **Attendance & Weekly Work Logs:** Students submit weekly work logs; staff mark session attendance and approve logs. `attendance_bps` (basis points `0..10000`, e.g., `8500` = `85.00%`) is computed server-side from attendance records (**Open Decision `BIZ-08`**).
- **Versioned Evaluation Rubric:** Admin edits create a **new immutable `rubric_version`** (criteria weights must sum to `100`). Existing evaluations remain bound to the rubric version under which they were graded.
- **Month-3 Decision Gate:** Default criteria for PPO Pathway shortlist: `total_score >= 70/100` AND `attendance >= 85%` AND `conduct_satisfactory = true` AND Installment 1 settled.
  - **PPO Pathway (`ppo`):** Eligible for Months 4–6 live supervised projects and `₹12,000/month` merit stipend (subject to monthly verification & Installment 2 standing).
  - **Improvement & OJT Pathway (`improvement`):** Continues full 6 months with targeted mentoring and Month 5/6 reassessments (**Open Decision `BIZ-10`**).
- **Appeals:** Students may appeal finalized evaluations within an appeal window; HR/Admin resolves appeals (`upheld`, `adjusted`, `rejected`) with full audit trail.
- **Completion & PPO:** Completion certificate and PPO Full-Time Offer Letter (`₹3–4 LPA` indicative CTC) are separate credentials with distinct eligibility rules (**Open Decision `BIZ-12`**).

---

## 5. Business-Rule Contradictions Verified in Existing Code

| ID | Contradiction Found in Repo | Affected Files | Reconciled Phase 0 Handling |
| :--- | :--- | :--- | :--- |
| **CONTRA-01** | FAQ says pay Installment 1 right after booking slot; Dashboard & Onboarding Flow require waiting until PMRG marks student `Selected`; `registerWithSlot` sets Installment 1 `status: "due"` immediately upon registration. | `src/lib/internship-data.ts:244`, `src/app/(portal)/dashboard/page.tsx:87`, `src/lib/auth-context.tsx:300` | Backend locks Installment 1 as `upcoming` during `slot_booked` and transitions to `due` only when `onboarding_stage` reaches `selected`. FAQ copy flagged for frontend team update (`FRONTEND_ISSUE_REGISTER.md`). |
| **CONTRA-02** | `internship/page.tsx:126` comment references "4 Technical Tracks" and `careers/page.tsx` lists 4 intern roles (`Frontend`, `AI/ML Research`, `Cloud & DevOps`, `UI/UX Design`), while `TECHNICAL_TRACKS` defines 6 tracks (and no UI/UX track). | `src/app/internship/page.tsx:126`, `src/app/company/careers/page.tsx`, `src/lib/internship-data.ts:15-94` | `tracks` table seeds the 6 active `TECHNICAL_TRACKS`; career listings & comments flagged for reconciliation. |
| **CONTRA-03** | `admin/settings/page.tsx:188-189` lets Admin pick Month 2 or Month 3 for Installment 2 due trigger, while `payments/page.tsx:66` hardcodes `"Due Now (Month 2)"` for *any* due installment (even Installment 1). | `src/app/admin/settings/page.tsx:180-190`, `src/app/(portal)/payments/page.tsx:66` | Backend computes `due_at` and labels from cohort's `installment2_due_month` and installment number. |
| **CONTRA-04** | `admin/page.tsx:720` combines `"Full-Time Offer + Certificate Issued"` into one `ppoStatus = "offered"` option, whereas `InternshipClientSections.tsx:260` promises a 6-month completion certificate to *every* enrolled student (including Improvement track). | `src/app/admin/page.tsx:720`, `src/components/internship/InternshipClientSections.tsx:260` | Separated into independent `issued_credentials` types (`completion_certificate` vs `ppo_offer_letter`). |
| **CONTRA-05** | `admin/page.tsx:200-202` assumes every student with `companyEmail` is `onboarded`, and `auth-context.tsx:367-376` grants `onboarded` immediately on email string entry, while `dashboard/page.tsx` treats `paid-awaiting-email` as awaiting IT provisioning. | `src/app/admin/page.tsx:200-202`, `src/lib/auth-context.tsx:367-376`, `src/app/(portal)/dashboard/page.tsx:103-112` | Introduced `email_provisioning_jobs` state machine (`pending -> in_progress -> provisioned -> failed`) explicitly driving `paid_awaiting_email -> onboarded`. |
| **CONTRA-06** | `robots.ts` blocks `GPTBot`, `CCBot`, `Google-Extended` across `/`, while `/llms.txt` (`src/app/llms.txt/route.ts`) was added specifically for Agentic Browsing / LLM discovery. | `src/app/robots.ts:12-15`, `src/app/llms.txt/route.ts` | Flagged in marketing workstream for SEO/AEO policy decision. |
| **CONTRA-07** | `terms/page.tsx:19` requires age >= 18 unless institutionally authorized; `privacy-policy/page.tsx:82` mentions under-18 verifiable parental consent; `/register` collects neither date of birth nor age confirmation. | `src/app/terms/page.tsx:19`, `src/app/privacy-policy/page.tsx:82`, `src/app/(auth)/register/page.tsx` | Added `BIZ-01` stakeholder blocker; registration schema reserves consent & age/guardian verification hooks. |

---

## 6. Unresolved Stakeholder Decisions & Phase Blockers

| Decision ID | Topic | Question Requiring Stakeholder Approval | Blocks Phase(s) |
| :--- | :--- | :--- | :--- |
| **BIZ-01** | Eligibility & Minors | **Partially Resolved (Sprint A1):** Only candidates aged **18 years or older** (exact calendar date calculation from `date_of_birth`) are eligible; no parental/guardian consent workflow. **Still Open:** Exact reference-date timezone/policy (e.g., registration/submission UTC vs IST calendar date). | Phase 3 (Sprint A1), Phase 8 |
| **BIZ-02** | Track Selection Cap | **Partially Resolved (Sprint A1):** The maximum number of tracks selectable must be **administrator-configurable** (`max_tracks_selectable` persisted in PostgreSQL, no hardcoded production default; missing/invalid config blocks track selection/submission). **Still Open:** Scope of limit (per programme vs per application vs per candidate across cohorts) and whether multi-track affects fees or mentor assignment. | Phase 3 (Sprint A1) |
| **BIZ-03** | Cohort Seat Consumption | **Partially Resolved (Sprint A1):** Registration, application creation, application submission, and interview scheduling do **not** consume a seat; **successful selection reserves a seat** and **verified payment confirms the reserved seat**. **Still Open:** Reservation duration/expiry, cancellation, release, reallocation, and waitlist policies. | Phase 3 (Sprint A1), Phase 4 (Sprint A3/A4) |
| **BIZ-04** | Slot Rules & No-Show | **Partially Resolved (Sprint A0):** Both candidate self-booking of available slots and admin assignment of interview slots are approved. **Still Open:** Slot capacity (1:1 vs panel concurrency), slot duration, reschedule/cancellation cutoff hours, max reschedules allowed, and no-show policy (auto-reject vs retry). | Phase 3 (Sprint A3) |
| **BIZ-05** | Fee Model & GST | **Open (Updated Sprint A0):** Fee structure and fee amount are **undecided** (do not assume `₹4,000/mo`, registration fee, programme fee, or installment structure until stakeholder approval). Confirm exact commercial fee structure, fee amount, whether prices are **GST-inclusive** or **+18% GST**, and PMRG GSTIN / SAC code for invoices. | Phase 5 (Sprint A4) |
| **BIZ-06** | Coupons & Refunds | Confirm coupon rules (flat vs %, installment applicability, stackability, expiry, per-cohort limits) and exact refund eligibility matrix (full refund before onboarding vs partial vs non-refundable after Day N). | Phase 5 (Sprint A4) |
| **BIZ-07** | Installment 2 & Overdue | Confirm whether installment model applies (pending `BIZ-05` fee structure), exact due date trigger, grace period, late fee (if any), and restriction rules for overdue payments. | Phase 5, Phase 6 (Sprint A4 / Post-Admission) |
| **BIZ-08** | Attendance Formula | Confirm how `attendance_bps` is calculated (live session roll-call vs approved weekly work logs vs combined) and minimum threshold enforcement for Month-3 & monthly stipends. | Phase 6 (Post-Admission) |
| **BIZ-09** | Payment Gateway & Meeting API | **Partially Resolved (Sprint A0):** **Cashfree** is approved as the payment gateway, and **online interviews with manually supplied meeting links** are approved. **Still Open:** Cashfree merchant/KYC/environment credentials, webhook secret/IP allowlist, and meeting link validation/expiry policies. | Phase 3 / Sprint A3 (Meeting), Phase 5 / Sprint A4 (Payment) |
| **BIZ-10** | Improvement Reassessment | For Month-3 Improvement/OJT interns reassessed in Months 5 & 6: if they pass `>= cutoff`, do they receive stipend for remaining months (e.g., Month 6) or only PPO eligibility? | Phase 6 |
| **BIZ-11** | Stipend Tax & KYC | Are `₹12,000/mo` stipends paid net or subject to TDS/PAN verification? Is Installment 2 payment a mandatory prerequisite to disburse Month 4–6 stipends? | Phase 5, Phase 6 |
| **BIZ-12** | Completion & Appeals | Confirm exact completion certificate criteria (both pathways?), appeal submission window (e.g., 7 days), and who holds final override authority (`hr` vs `admin`). | Phase 6 |
| **BIZ-13** | Data Retention & Privacy Officer | Name the DPDP Grievance Officer (required on `/privacy-policy`) and approve retention windows (e.g., 90d–180d for unverified/rejected leads, 3y for alumni records, 8y for tax/financial records). | Phase 7, Phase 8 |
| **BIZ-14** | Company Email Provisioning | Should `@pmrgsolution.com` provisioning be manual Admin IT fulfillment (marking job provisioned after creating mailbox) or automated Google Workspace / M365 Admin SDK, and can company email login also trigger password/OTP flows? | Phase 4 |

---

## 7. Newly Approved Sprint A0 Business Decisions & Conflict Escalations (2026-12-04)

### 7.1 Approved Business Decisions

1. **Payment Gateway:** **Cashfree** is the selected payment gateway (partially resolves `BIZ-09`).
2. **Payment Timing:** Payment occurs **after interview and successful selection** (`Registration → Application → Interview Scheduling → Interview Evaluation → Selection → Payment Eligibility → Verified Payment → Admission Completion`).
3. **No Pre-Selection Payment:** Candidates must **not** be required to pay before registration or interview.
4. **Fee Structure Undecided:** Fee structure is **undecided** (`BIZ-05`). Do not assume payment is a registration fee, programme fee, or installment category until stakeholder sign-off.
5. **Fee Amount Undecided:** Fee amount is **undecided** (`BIZ-05`). Do not invent or hardcode production fee amounts.
6. **Dual Interview Scheduling Modes:** Interview scheduling supports **both**:
   - Candidate booking of available interview slots.
   - Admin assignment of interview slots.
7. **Online Interviews with Manual Link:** Interviews are conducted **online with a manually supplied meeting link** (partially resolves `BIZ-09`).
8. **Admin Portal Visibility:** The admin portal must expose authorized registration details, payment details, and interview schedules.
9. **Candidate Portal Visibility:** The candidate portal must expose the candidate's own registration details, payment details, and interview schedule.
10. **Single Authoritative Backend Source:** Candidate and admin views must use the **same authoritative backend records** in PostgreSQL (`pmrg.*`).
11. **Post-Admission Lifecycle Deferred:** Internship onboarding (`@pmrgsolution.com` provisioning, portal unlock) and subsequent lifecycle features (attendance, work logs, evaluations, stipends, credentials) are **deferred** until the Admission Milestone (`Sprint A0–A5`) is accepted.
12. **Corporate Website & Frontend Unchanged:** The corporate website and existing Next.js frontend (`src/`) remain **unchanged**.

### 7.2 Escalated Conflicts & Unresolved Contradictions

| Conflict | Existing Spec Assumption | Newly Approved Rule | Resolution / Escalation Status |
| :--- | :--- | :--- | :--- |
| **Fee Structure & Amount (`BIZ-05`)** | `BRD.md` Section 4.4, `DATABASE_SCHEMA.md` (`cohorts.monthly_fee_paise`), and `API_CONTRACTS.md` (`m1-3`/`m4-6` installments) assume `₹4,000/month` (`400000` paise) and a two-installment structure. | Fee structure and fee amount are **undecided**; payment must not be assumed to be a registration fee, programme fee, or installment until approved. | **Escalated (`BIZ-05`):** Payment order creation and fee configuration in Sprint A4 remain **blocked** until stakeholders approve the fee structure and amount. |
| **Admin Slot Assignment (`BIZ-04`)** | `API_CONTRACTS.md` Section 3.4/3.6 only documents candidate self-booking (`POST /student/slots/book`) and admin reschedule (`POST /admin/bookings/{id}/reschedule`), without a direct admin slot-assignment endpoint. | Interview scheduling must support **both** candidate booking and admin assignment of interview slots. | **Reconciled in API Planning:** Added proposed admin slot-assignment contract (`POST /api/v1/admin/bookings/assign`) for Sprint A3; slot duration/cutoff/capacity/cancellation rules remain open under `BIZ-04`. |
| **Onboarding vs Admission Boundary** | `IMPLEMENTATION_PLAN.md` Phase 4 groups selection, payment gating, and company email onboarding together. | Onboarding and subsequent lifecycle features are **deferred** until the admission milestone (`A0–A5`) is accepted. | **Reconciled in Roadmap:** Admission Milestone (`A0–A5`) concludes at verified payment and admission completion; company email provisioning and post-admission portal features remain in deferred Phase 4/6. |


## Sprint A4 approved admission payment decisions

BIZ-05 now specifies an administrator-configured single full INR programme fee. Fee activation is explicit and there is no default. Discounts, additional charges, installments and currency conversion are excluded. Production amounts, zero-fee policy, GST treatment and the legal invoice format remain open. A4 snapshots the fee at payment availability as a provisional production lock-in point.

BIZ-03 and BIZ-07 specify a deadline that starts only when an administrator activates payment for a selected applicant with a reserved seat, active fee, cohort duration and configured provider. Preserve legacy reservations before activation. Preserve expired reservations and record late verified charges for reconciliation. Release, reallocation, waitlist, grace period, extensions and the disposition of late payments remain open.

BIZ-06 requires recorded refund approval and an applicable approved policy. Eligibility, amount, partial refunds, refund window and admission consequences remain open. A4 executes full refunds only under the explicitly enabled local synthetic policy. BIZ-09 keeps Cashfree as the provider, with merchant settings and hosted verification pending. Payment completion ends the A4 workflow.
