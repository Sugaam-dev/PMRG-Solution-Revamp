# Database Schema Specification — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
**Target Engine:** PostgreSQL 16+ (Docker locally, Supabase PostgreSQL hosted)  
**Target Schema:** `pmrg` (isolated from `public` and unexposed to Supabase PostgREST Data API)  
**Monetary Standard:** Integer paise in `BIGINT` (`INR` only; `₹1.00 = 100 paise`)  
**Total Table Inventory:** **42 Tables** (100% reconciled with ERD Diagram 4)

---

## 1. Schema Isolation, Least-Privilege Roles & Supabase RLS Evaluation

### 1.1 Dedicated Schema & Data API Lockdown
- All 42 application tables, custom constraints, sequences, and triggers reside in schema **`pmrg`**, NOT `public`.
- In Supabase hosted environments:
  1. `pmrg` is **omitted** from PostgREST's `Exposed schemas` configuration.
  2. Explicit privilege revocation blocks browser roles completely:
     ```sql
     REVOKE ALL ON SCHEMA pmrg FROM PUBLIC, anon, authenticated;
     REVOKE ALL ON ALL TABLES IN SCHEMA pmrg FROM PUBLIC, anon, authenticated;
     REVOKE ALL ON ALL SEQUENCES IN SCHEMA pmrg FROM PUBLIC, anon, authenticated;
     REVOKE ALL ON ALL FUNCTIONS IN SCHEMA pmrg FROM PUBLIC, anon, authenticated;
     ```
  3. As defense-in-depth, `ALTER TABLE pmrg.<table> ENABLE ROW LEVEL SECURITY;` with zero permissive policies for `anon`/`authenticated` ensures even accidental schema exposure returns 0 rows.

### 1.2 Migration Role vs. Least-Privilege Runtime Role

| Role | Purpose | Privileges Granted | Explicitly Denied |
| :--- | :--- | :--- | :--- |
| **`pmrg_migrator`** | Executes `golang-migrate` DDL migrations in CI/CD & local setup. | `CREATE`, `USAGE` on schema `pmrg`; table/type/index/trigger ownership; `CREATE ROLE` NOT granted. | Never used by running Go API/Worker containers. |
| **`pmrg_app`** | Used exclusively by Go API & Worker via `pgxpool`. | `USAGE` on `pmrg`; `SELECT, INSERT, UPDATE, DELETE` on operational tables; `SELECT, INSERT` ONLY on `pmrg.audit_logs` & `pmrg.consent_records`; `USAGE, SELECT` on sequences. | **No DDL** (`CREATE/ALTER/DROP`); **No `UPDATE`/`DELETE` on `pmrg.audit_logs` or `pmrg.consent_records`**; no superuser or `auth.*` write access. |

---

## 2. Canonical Table Inventory (42 Tables)

1. `pmrg.app_users`
2. `pmrg.user_roles`
3. `pmrg.user_emails`
4. `pmrg.cohorts`
5. `pmrg.programme_faqs`
6. `pmrg.tracks`
7. `pmrg.stored_files`
8. `pmrg.student_profiles`
9. `pmrg.coupons`
10. `pmrg.pricing_snapshots`
11. `pmrg.enrollments`
12. `pmrg.enrollment_tracks`
13. `pmrg.interview_days`
14. `pmrg.interview_slots`
15. `pmrg.interview_bookings`
16. `pmrg.attendance_records`
17. `pmrg.weekly_work_logs`
18. `pmrg.rubric_versions`
19. `pmrg.rubric_criteria`
20. `pmrg.evaluations`
21. `pmrg.evaluation_scores`
22. `pmrg.evaluation_appeals`
23. `pmrg.milestones`
24. `pmrg.enrollment_milestones`
25. `pmrg.installments`
26. `pmrg.coupon_redemptions`
27. `pmrg.payment_attempts`
28. `pmrg.refunds`
29. `pmrg.invoice_sequences`
30. `pmrg.stipend_payouts`
31. `pmrg.issued_credentials`
32. `pmrg.email_provisioning_jobs`
33. `pmrg.notifications`
34. `pmrg.notification_deliveries`
35. `pmrg.outbox_events`
36. `pmrg.webhook_events`
37. `pmrg.idempotency_records`
38. `pmrg.audit_logs`
39. `pmrg.consent_records`
40. `pmrg.privacy_requests`
41. `pmrg.contact_inquiries`
42. `pmrg.newsletter_subscriptions`

---

## 3. Database ERD (Diagram 4 — All 42 Tables Reconciled)

```mermaid
erDiagram
    app_users ||--o{ user_roles : has
    app_users ||--o{ user_emails : owns
    app_users ||--o| student_profiles : has_profile
    app_users ||--o{ stored_files : uploads
    app_users ||--o{ notifications : receives
    app_users ||--o{ consent_records : grants
    app_users ||--o{ privacy_requests : submits

    cohorts ||--o{ programme_faqs : has
    cohorts ||--o{ enrollments : contains
    cohorts ||--o{ interview_days : schedules
    cohorts ||--o{ rubric_versions : configures
    cohorts ||--o{ milestones : defines
    cohorts ||--o{ coupons : scopes
    cohorts ||--o{ pricing_snapshots : prices

    student_profiles ||--o{ enrollments : applies_in
    stored_files ||--o| student_profiles : resume_of

    enrollments ||--o{ enrollment_tracks : selects
    tracks ||--o{ enrollment_tracks : assigned_to
    enrollments ||--o{ interview_bookings : books
    enrollments ||--o{ attendance_records : logs
    enrollments ||--o{ weekly_work_logs : submits
    enrollments ||--o{ evaluations : graded_in
    enrollments ||--o{ evaluation_appeals : appeals
    enrollments ||--o{ enrollment_milestones : tracks
    enrollments ||--o{ pricing_snapshots : quoted_by
    enrollments ||--o{ installments : owes
    enrollments ||--o{ coupon_redemptions : redeems
    enrollments ||--o{ payment_attempts : initiates
    enrollments ||--o{ stipend_payouts : earns
    enrollments ||--o{ issued_credentials : receives
    enrollments ||--o{ email_provisioning_jobs : provisions

    interview_days ||--o{ interview_slots : contains
    interview_slots ||--o{ interview_bookings : reserves

    rubric_versions ||--o{ rubric_criteria : contains
    rubric_versions ||--o{ evaluations : snapshots
    evaluations ||--o{ evaluation_scores : scores
    rubric_criteria ||--o{ evaluation_scores : measures
    evaluations ||--o{ evaluation_appeals : disputed_by
    stored_files ||--o{ evaluation_appeals : attaches

    milestones ||--o{ enrollment_milestones : tracks

    coupons ||--o{ pricing_snapshots : discounts
    coupons ||--o{ coupon_redemptions : tracks
    pricing_snapshots ||--o{ installments : breaks_down
    installments ||--o{ coupon_redemptions : applies_to
    installments ||--o{ payment_attempts : paid_via
    installments ||--o{ refunds : refunded_from
    payment_attempts ||--o{ refunds : reverses
    invoice_sequences ||..o{ installments : numbers

    stored_files ||--o{ issued_credentials : stores
    notifications ||--o{ notification_deliveries : dispatches

    consent_records ||--o{ contact_inquiries : authorizes
    consent_records ||--o{ newsletter_subscriptions : authorizes

    outbox_events ||..o{ notification_deliveries : triggers
    webhook_events ||..o{ payment_attempts : reconciles
    idempotency_records ||..o{ payment_attempts : guards
    audit_logs ||..o{ enrollments : audits
```

---

## 4. Detailed Table Specifications

### 4.1 Identity & Access (`app_users`, `user_roles`, `user_emails`)

#### 1. `pmrg.app_users`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `auth_subject UUID NOT NULL` (links 1:1 to Supabase `auth.users.id`)
  - `full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 150)`
  - `primary_email TEXT NOT NULL CHECK (primary_email = lower(trim(primary_email)))`
  - `phone TEXT`
  - `status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending_verification', 'active', 'suspended', 'deleted'))`
  - `tokens_valid_after TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `last_login_at TIMESTAMPTZ`
  - `deleted_at TIMESTAMPTZ`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints & Indexes:** `UNIQUE (auth_subject)`, `UNIQUE (primary_email)`, partial index on `status WHERE deleted_at IS NULL`.
- **Deletion/Retention:** Soft delete + PII anonymization upon approved DPDP erasure after tax/legal hold expiry.
- **Invariants:** Every session JWT `iat` must satisfy `iat >= tokens_valid_after`.
- **Auth Boundary:** Readable by owner (`GET /auth/me`) and `admin`/`hr`; status & `tokens_valid_after` mutable only by `admin` or auth lifecycle endpoints.

#### 2. `pmrg.user_roles`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE CASCADE`
  - `role TEXT NOT NULL CHECK (role IN ('student', 'mentor', 'hr', 'admin'))`
  - `granted_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`
  - `granted_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `revoked_at TIMESTAMPTZ`
- **Constraints & Indexes:** `UNIQUE (user_id, role) WHERE revoked_at IS NULL` (partial unique index); index `(user_id) WHERE revoked_at IS NULL`.
- **Deletion/Retention:** Historical grant/revocation preserved for audit; cascade only on hard user purge.
- **Invariants:** Privileged roles (`mentor`, `hr`, `admin`) require `aal2` MFA in HTTP middleware.
- **Auth Boundary:** Grant/revoke restricted strictly to `admin` with `aal2` MFA + self-escalation check.

#### 3. `pmrg.user_emails`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE CASCADE`
  - `email TEXT NOT NULL CHECK (email = lower(trim(email)))`
  - `email_type TEXT NOT NULL CHECK (email_type IN ('personal', 'company'))`
  - `is_primary_login BOOLEAN NOT NULL DEFAULT false`
  - `is_login_enabled BOOLEAN NOT NULL DEFAULT false`
  - `verified_at TIMESTAMPTZ`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints & Indexes:**
  - `UNIQUE (email)` — **Global collision prevention across BOTH personal and company emails!**
  - Partial unique `UNIQUE (user_id, email_type)` ensuring max 1 active personal and 1 active company email per user.
  - `CHECK (email_type <> 'company' OR email LIKE '%@pmrgsolution.com')`.
- **Deletion/Retention:** Retained for user lifecycle; company emails deactivated (`is_login_enabled = false`) upon withdrawal/completion per offboarding policy.
- **Invariants:** A user cannot log in with an unverified or disabled email.
- **Auth Boundary:** Personal email read-only after registration; company email created exclusively by `admin` or provisioning worker.

---

### 4.2 Programme Configuration (`cohorts`, `programme_faqs`, `tracks`)

#### 4. `pmrg.cohorts`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `code TEXT NOT NULL UNIQUE`
  - `name TEXT NOT NULL`
  - `status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed', 'active', 'completed'))`
  - `registration_open BOOLEAN NOT NULL DEFAULT false`
  - `max_seats INT NOT NULL CHECK (max_seats > 0)`
  - `duration_months SMALLINT NOT NULL DEFAULT 6 CHECK (duration_months BETWEEN 1 AND 24)`
  - `monthly_fee_paise BIGINT NOT NULL CHECK (monthly_fee_paise >= 0)`
  - `ppo_stipend_paise BIGINT NOT NULL CHECK (ppo_stipend_paise >= 0)`
  - `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`
  - `tax_rate_bps INT NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000)`
  - `tax_inclusive BOOLEAN NOT NULL DEFAULT true`
  - `indicative_ctc_label TEXT NOT NULL`
  - `installment2_due_month SMALLINT NOT NULL DEFAULT 2 CHECK (installment2_due_month BETWEEN 1 AND 6)`
  - `slot_duration_minutes SMALLINT NOT NULL DEFAULT 60 CHECK (slot_duration_minutes IN (15, 30, 45, 60, 90))`
  - `cutoff_score SMALLINT NOT NULL DEFAULT 70 CHECK (cutoff_score BETWEEN 0 AND 100)`
  - `min_attendance_bps INT NOT NULL DEFAULT 8500 CHECK (min_attendance_bps BETWEEN 0 AND 10000)`
  - `weekly_target_hours_min SMALLINT NOT NULL DEFAULT 35 CHECK (weekly_target_hours_min > 0)`
  - `weekly_target_hours_max SMALLINT NOT NULL DEFAULT 40 CHECK (weekly_target_hours_max >= weekly_target_hours_min)`
  - `starts_on DATE`
  - `ends_on DATE`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** Partial index on `(status, registration_open)` for public active cohort lookup.
- **Deletion/Retention:** `ON DELETE RESTRICT` from enrollments; archived via `status = 'completed'`.
- **Invariants:** Changes to fee/cutoff affect new quotes/versions only, never mutating existing `pricing_snapshots` or finalized `evaluations`.
- **Auth Boundary:** Public read of active open cohort; write restricted to `admin`.

#### 5. `pmrg.programme_faqs`
- **Columns:** `id UUID PK`, `cohort_id UUID REFERENCES pmrg.cohorts(id) ON DELETE CASCADE`, `question TEXT NOT NULL`, `answer TEXT NOT NULL`, `display_order INT NOT NULL DEFAULT 0`, `is_published BOOLEAN NOT NULL DEFAULT true`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Indexes:** `(cohort_id, display_order) WHERE is_published = true`.
- **Auth Boundary:** Public read; `admin` write.

#### 6. `pmrg.tracks`
- **Columns:** `id UUID PK`, `slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$')`, `badge TEXT NOT NULL`, `title TEXT NOT NULL`, `short_title TEXT NOT NULL`, `tagline TEXT NOT NULL`, `description TEXT NOT NULL`, `tools JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(tools) = 'array')`, `capstone_example TEXT NOT NULL`, `accent_gradient TEXT`, `glow_color TEXT`, `display_order INT NOT NULL DEFAULT 0`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Indexes:** `(is_active, display_order)`.
- **Deletion/Retention:** Soft deactivate via `is_active = false`; `RESTRICT` delete if referenced in `enrollment_tracks`.
- **Auth Boundary:** Public read; `admin` write.

---

### 4.3 Private Files (`stored_files`) & Profiles (`student_profiles`, `enrollments`, `enrollment_tracks`)

#### 7. `pmrg.stored_files`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `owner_user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`
  - `bucket TEXT NOT NULL CHECK (bucket IN ('pmrg-resumes-private', 'pmrg-credentials-private', 'pmrg-appeals-private', 'pmrg-invoices-private'))`
  - `object_key TEXT NOT NULL`
  - `purpose TEXT NOT NULL CHECK (purpose IN ('resume', 'appeal_evidence', 'completion_certificate', 'ppo_offer_letter', 'invoice_pdf'))`
  - `original_filename TEXT NOT NULL`
  - `declared_mime_type TEXT NOT NULL`
  - `detected_mime_type TEXT`
  - `size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760)`
  - `sha256_hex TEXT`
  - `upload_status TEXT NOT NULL DEFAULT 'initiated' CHECK (upload_status IN ('initiated', 'uploaded', 'expired', 'deleted'))`
  - `scan_status TEXT NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending', 'scanning', 'clean', 'infected', 'scan_failed'))`
  - `scan_detail TEXT`
  - `upload_expires_at TIMESTAMPTZ NOT NULL`
  - `uploaded_at TIMESTAMPTZ`
  - `scanned_at TIMESTAMPTZ`
  - `retention_until TIMESTAMPTZ`
  - `deleted_at TIMESTAMPTZ`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints & Indexes:** `UNIQUE (bucket, object_key)`; index `(upload_status, upload_expires_at)` for expiry sweeper; index `(owner_user_id, purpose)`.
- **Invariants:** Download URL issuance strictly checks `upload_status = 'uploaded' AND scan_status = 'clean' AND deleted_at IS NULL`.
- **Auth Boundary:** Owner read/initiate; `admin`/`hr` authorized read for resumes/appeals; assigned `mentor` read for mentee resumes only.

#### 8. `pmrg.student_profiles`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `user_id UUID NOT NULL UNIQUE REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`
  - `intern_code TEXT NOT NULL UNIQUE`
  - `college TEXT NOT NULL`
  - `degree TEXT NOT NULL`
  - `graduation_year SMALLINT NOT NULL CHECK (graduation_year BETWEEN 2000 AND 2100)`
  - `city TEXT NOT NULL`
  - `github_url TEXT`
  - `linkedin_url TEXT`
  - `resume_file_id UUID REFERENCES pmrg.stored_files(id) ON DELETE SET NULL`
  - `payout_upi_or_account_masked TEXT`
  - `payout_account_encrypted BYTEA` (AES-GCM encrypted full UPI/bank account number using backend KMS/data key)
  - `payout_ifsc TEXT`
  - `payout_verified_at TIMESTAMPTZ`
  - `capstone_title TEXT`
  - `capstone_repo_url TEXT`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Indexes:** `UNIQUE (user_id)`, `UNIQUE (intern_code)`.
- **Invariants:** Raw bank/UPI string encrypted at rest; API returns masked representation (`••••1234` / `a***@okaxis`).
- **Auth Boundary:** Student owns own profile; `admin`/`hr` can inspect; `mentor` sees academic/portfolio fields (NOT payout bank details!).

#### 9. `pmrg.coupons` *(Defined before `pricing_snapshots`)*
- **Columns:** `id UUID PK`, `code TEXT NOT NULL UNIQUE CHECK (code = upper(trim(code)))`, `cohort_id UUID REFERENCES pmrg.cohorts(id) ON DELETE CASCADE`, `discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed_paise'))`, `discount_value BIGINT NOT NULL CHECK (discount_value > 0)`, `max_redemptions INT CHECK (max_redemptions IS NULL OR max_redemptions > 0)`, `redeemed_count INT NOT NULL DEFAULT 0 CHECK (redeemed_count >= 0)`, `applies_to_installment SMALLINT CHECK (applies_to_installment IS NULL OR applies_to_installment IN (1, 2))`, `valid_from TIMESTAMPTZ NOT NULL`, `valid_until TIMESTAMPTZ NOT NULL CHECK (valid_until > valid_from)`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `CHECK (max_redemptions IS NULL OR redeemed_count <= max_redemptions)`; `CHECK (discount_type <> 'percent' OR discount_value <= 100)`.
- **Auth Boundary:** `admin` write; student validation via `/payments/quote` only.

#### 10. `pmrg.pricing_snapshots`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT` (migration DDL creates `enrollments` prior to `pricing_snapshots` to avoid circular FKs), `cohort_id UUID NOT NULL REFERENCES pmrg.cohorts(id) ON DELETE RESTRICT`, `monthly_fee_paise BIGINT NOT NULL CHECK (monthly_fee_paise >= 0)`, `months_total SMALLINT NOT NULL CHECK (months_total > 0)`, `gross_total_paise BIGINT NOT NULL CHECK (gross_total_paise >= 0)`, `coupon_id UUID REFERENCES pmrg.coupons(id) ON DELETE SET NULL`, `discount_total_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_total_paise >= 0)`, `tax_rate_bps INT NOT NULL CHECK (tax_rate_bps BETWEEN 0 AND 10000)`, `tax_inclusive BOOLEAN NOT NULL`, `tax_total_paise BIGINT NOT NULL DEFAULT 0 CHECK (tax_total_paise >= 0)`, `net_payable_total_paise BIGINT NOT NULL CHECK (net_payable_total_paise >= 0)`, `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`, `pricing_hash TEXT NOT NULL`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Indexes:** Partial unique `(enrollment_id) WHERE is_active = true`; `(cohort_id)`.
- **Invariants:** Immutable once payment attempt starts; recalculation (e.g. applying coupon prior to checkout) marks previous unpaid snapshot `is_active = false` and inserts a new snapshot.

#### 11. `pmrg.enrollments`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `student_id UUID NOT NULL REFERENCES pmrg.student_profiles(id) ON DELETE RESTRICT`
  - `cohort_id UUID NOT NULL REFERENCES pmrg.cohorts(id) ON DELETE RESTRICT`
  - `mentor_user_id UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`
  - `onboarding_stage TEXT NOT NULL DEFAULT 'registered_unverified' CHECK (onboarding_stage IN ('registered_unverified', 'slot_booked', 'selected', 'rejected', 'paid_awaiting_email', 'onboarded', 'completed', 'withdrawn', 'suspended'))`
  - `interaction_status TEXT NOT NULL DEFAULT 'pending' CHECK (interaction_status IN ('pending', 'slot_selected', 'completed', 'no_show', 'cancelled'))`
  - `pathway TEXT NOT NULL DEFAULT 'pending_review' CHECK (pathway IN ('pending_review', 'ppo', 'improvement'))`
  - `ppo_status TEXT NOT NULL DEFAULT 'evaluating' CHECK (ppo_status IN ('evaluating', 'shortlisted', 'offered', 'declined', 'not_selected'))`
  - `current_month SMALLINT NOT NULL DEFAULT 1 CHECK (current_month BETWEEN 1 AND 6)`
  - `attendance_bps INT NOT NULL DEFAULT 10000 CHECK (attendance_bps BETWEEN 0 AND 10000)`
  - `selected_at TIMESTAMPTZ`
  - `onboarded_at TIMESTAMPTZ`
  - `withdrawn_at TIMESTAMPTZ`
  - `completed_at TIMESTAMPTZ`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints & Indexes:** `UNIQUE (student_id, cohort_id)`; indexes on `(cohort_id, onboarding_stage)` and `(mentor_user_id) WHERE mentor_user_id IS NOT NULL`.
- **Auth Boundary:** Student reads own enrollment; `mentor` reads assigned mentees only; `hr`/`admin` manage lifecycle.

#### 12. `pmrg.enrollment_tracks`
- **Columns:** `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE CASCADE`, `track_id UUID NOT NULL REFERENCES pmrg.tracks(id) ON DELETE RESTRICT`, `is_primary BOOLEAN NOT NULL DEFAULT false`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `PRIMARY KEY (enrollment_id, track_id)`; partial unique `(enrollment_id) WHERE is_primary = true`.

---

### 4.4 Interview Scheduling (`interview_days`, `interview_slots`, `interview_bookings`)

#### 13. `pmrg.interview_days`
- **Columns:** `id UUID PK`, `cohort_id UUID NOT NULL REFERENCES pmrg.cohorts(id) ON DELETE CASCADE`, `interview_date DATE NOT NULL`, `day_label TEXT NOT NULL`, `is_active BOOLEAN NOT NULL DEFAULT true`, `created_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (cohort_id, interview_date)`.
- **Deletion:** Blocked if active confirmed bookings exist under child slots.

#### 14. `pmrg.interview_slots`
- **Columns:** `id UUID PK`, `day_id UUID NOT NULL REFERENCES pmrg.interview_days(id) ON DELETE CASCADE`, `starts_at TIMESTAMPTZ NOT NULL`, `ends_at TIMESTAMPTZ NOT NULL`, `duration_minutes SMALLINT NOT NULL CHECK (duration_minutes > 0)`, `capacity INT NOT NULL DEFAULT 1 CHECK (capacity > 0)`, `booked_count INT NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity)`, `status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'blocked', 'cancelled'))`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints & Indexes:** `CHECK (ends_at > starts_at)`, `UNIQUE (day_id, starts_at)`, index `(day_id, status, starts_at)`.
- **Invariants:** `booked_count` can NEVER exceed `capacity` or drop below `0` due to DB `CHECK` constraint.

#### 15. `pmrg.interview_bookings`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `slot_id UUID NOT NULL REFERENCES pmrg.interview_slots(id) ON DELETE RESTRICT`, `interviewer_user_id UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'rescheduled', 'cancelled', 'completed', 'no_show'))`, `meeting_provider TEXT`, `meeting_external_id TEXT`, `meeting_join_url TEXT`, `rescheduled_from_booking_id UUID REFERENCES pmrg.interview_bookings(id) ON DELETE SET NULL`, `cancel_reason TEXT`, `booked_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `cancelled_at TIMESTAMPTZ`, `completed_at TIMESTAMPTZ`.
- **Constraints & Indexes:** Partial unique `UNIQUE (enrollment_id) WHERE status = 'confirmed'` (one active confirmed booking per enrollment); index `(slot_id, status)`.
- **Auth Boundary:** Student views/books/reschedules own booking; `hr`/`admin` record decisions and attach meeting links.

---

### 4.5 Internship Operations (`attendance_records`, `weekly_work_logs`, `rubric_versions`, `rubric_criteria`, `evaluations`, `evaluation_scores`, `evaluation_appeals`, `milestones`, `enrollment_milestones`)

#### 16. `pmrg.attendance_records`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `session_date DATE NOT NULL`, `session_type TEXT NOT NULL CHECK (session_type IN ('standup', 'workshop', 'mentor_review', 'project_sprint'))`, `status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'excused', 'late'))`, `marked_by UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `notes TEXT`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (enrollment_id, session_date, session_type)`.

#### 17. `pmrg.weekly_work_logs`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `week_start_date DATE NOT NULL`, `hours_logged NUMERIC(4,1) NOT NULL CHECK (hours_logged >= 0 AND hours_logged <= 120)`, `summary TEXT NOT NULL`, `deliverable_links JSONB NOT NULL DEFAULT '[]'`, `status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'revision_requested'))`, `reviewed_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `review_comment TEXT`, `submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `reviewed_at TIMESTAMPTZ`.
- **Constraints:** `UNIQUE (enrollment_id, week_start_date)`.

#### 18. `pmrg.rubric_versions`
- **Columns:** `id UUID PK`, `cohort_id UUID NOT NULL REFERENCES pmrg.cohorts(id) ON DELETE RESTRICT`, `version_number INT NOT NULL CHECK (version_number > 0)`, `name TEXT NOT NULL`, `cutoff_score SMALLINT NOT NULL CHECK (cutoff_score BETWEEN 0 AND 100)`, `min_attendance_bps INT NOT NULL CHECK (min_attendance_bps BETWEEN 0 AND 10000)`, `is_active BOOLEAN NOT NULL DEFAULT false`, `published_at TIMESTAMPTZ`, `created_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (cohort_id, version_number)`; partial unique `UNIQUE (cohort_id) WHERE is_active = true`.

#### 19. `pmrg.rubric_criteria`
- **Columns:** `id UUID PK`, `rubric_version_id UUID NOT NULL REFERENCES pmrg.rubric_versions(id) ON DELETE CASCADE`, `code TEXT NOT NULL`, `label TEXT NOT NULL`, `description TEXT NOT NULL`, `weight SMALLINT NOT NULL CHECK (weight > 0 AND weight <= 100)`, `display_order INT NOT NULL DEFAULT 0`.
- **Constraints:** `UNIQUE (rubric_version_id, code)`.
- **Invariants:** PostgreSQL constraint trigger validates `SUM(weight) = 100` before `rubric_versions.is_active` can be set `true` or `published_at` set non-null.

#### 20. `pmrg.evaluations`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `rubric_version_id UUID NOT NULL REFERENCES pmrg.rubric_versions(id) ON DELETE RESTRICT`, `checkpoint TEXT NOT NULL CHECK (checkpoint IN ('month_3', 'reassessment_m5', 'reassessment_m6', 'final_m6'))`, `evaluator_user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'finalized', 'appealed'))`, `total_score SMALLINT NOT NULL DEFAULT 0 CHECK (total_score BETWEEN 0 AND 100)`, `attendance_bps_snapshot INT NOT NULL CHECK (attendance_bps_snapshot BETWEEN 0 AND 10000)`, `conduct_satisfactory BOOLEAN NOT NULL DEFAULT true`, `recommended_pathway TEXT CHECK (recommended_pathway IN ('pending_review', 'ppo', 'improvement'))`, `remarks TEXT`, `finalized_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (enrollment_id, checkpoint)`.

#### 21. `pmrg.evaluation_scores`
- **Columns:** `id UUID PK`, `evaluation_id UUID NOT NULL REFERENCES pmrg.evaluations(id) ON DELETE CASCADE`, `criterion_id UUID NOT NULL REFERENCES pmrg.rubric_criteria(id) ON DELETE RESTRICT`, `score SMALLINT NOT NULL CHECK (score >= 0 AND score <= 100)`, `feedback TEXT`.
- **Constraints:** `UNIQUE (evaluation_id, criterion_id)`. Trigger enforces `score <= rubric_criteria.weight` and `criterion.rubric_version_id = evaluation.rubric_version_id`.

#### 22. `pmrg.evaluation_appeals`
- **Columns:** `id UUID PK`, `evaluation_id UUID NOT NULL REFERENCES pmrg.evaluations(id) ON DELETE RESTRICT`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `reason TEXT NOT NULL`, `evidence_file_id UUID REFERENCES pmrg.stored_files(id) ON DELETE SET NULL`, `status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'upheld', 'adjusted', 'rejected'))`, `reviewed_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `decision_notes TEXT`, `revised_total_score SMALLINT CHECK (revised_total_score IS NULL OR revised_total_score BETWEEN 0 AND 100)`, `submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `resolved_at TIMESTAMPTZ`.
- **Constraints:** Partial unique `UNIQUE (evaluation_id) WHERE status IN ('submitted', 'under_review')`.

#### 23. `pmrg.milestones`
- **Columns:** `id UUID PK`, `cohort_id UUID NOT NULL REFERENCES pmrg.cohorts(id) ON DELETE CASCADE`, `code TEXT NOT NULL`, `phase TEXT NOT NULL CHECK (phase IN ('foundation', 'track', 'capstone', 'live_project'))`, `title TEXT NOT NULL`, `subtitle TEXT NOT NULL`, `display_order INT NOT NULL DEFAULT 0`.
- **Constraints:** `UNIQUE (cohort_id, code)`.

#### 24. `pmrg.enrollment_milestones`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE CASCADE`, `milestone_id UUID NOT NULL REFERENCES pmrg.milestones(id) ON DELETE RESTRICT`, `status TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'in_progress', 'submitted', 'completed'))`, `submission_url TEXT`, `verified_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `verified_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (enrollment_id, milestone_id)`.
- **Invariants:** Student cannot transition to `completed`; only `mentor`/`hr`/`admin` sets `completed` + `verified_by`.

---

### 4.6 Financial Module (`installments`, `coupon_redemptions`, `payment_attempts`, `refunds`, `invoice_sequences`, `stipend_payouts`, `issued_credentials`)

#### 25. `pmrg.installments`
- **Columns:**
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`
  - `pricing_snapshot_id UUID NOT NULL REFERENCES pmrg.pricing_snapshots(id) ON DELETE RESTRICT`
  - `installment_number SMALLINT NOT NULL CHECK (installment_number IN (1, 2))`
  - `code TEXT NOT NULL CHECK (code IN ('m1-3', 'm4-6'))`
  - `label TEXT NOT NULL`
  - `months_covered TEXT NOT NULL`
  - `base_amount_paise BIGINT NOT NULL CHECK (base_amount_paise >= 0)`
  - `discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0)`
  - `tax_paise BIGINT NOT NULL DEFAULT 0 CHECK (tax_paise >= 0)`
  - `net_amount_paise BIGINT NOT NULL CHECK (net_amount_paise >= 0)`
  - `paid_paise BIGINT NOT NULL DEFAULT 0 CHECK (paid_paise >= 0)`
  - `refunded_paise BIGINT NOT NULL DEFAULT 0 CHECK (refunded_paise >= 0 AND refunded_paise <= paid_paise)`
  - `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`
  - `status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'due', 'processing', 'paid', 'overdue', 'partially_refunded', 'refunded', 'waived'))`
  - `due_at TIMESTAMPTZ`
  - `paid_at TIMESTAMPTZ`
  - `invoice_number TEXT UNIQUE`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- **Constraints:** `UNIQUE (enrollment_id, installment_number)`.
- **Retention:** Retained minimum 8 years per Indian tax/financial accounting requirements (`ON DELETE RESTRICT`).

#### 26. `pmrg.coupon_redemptions`
- **Columns:** `id UUID PK`, `coupon_id UUID NOT NULL REFERENCES pmrg.coupons(id) ON DELETE RESTRICT`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `installment_id UUID REFERENCES pmrg.installments(id) ON DELETE RESTRICT`, `discount_applied_paise BIGINT NOT NULL CHECK (discount_applied_paise >= 0)`, `status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'applied', 'released'))`, `redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `released_at TIMESTAMPTZ`.
- **Constraints:** Partial unique `UNIQUE (coupon_id, enrollment_id) WHERE status IN ('reserved', 'applied')`.

#### 27. `pmrg.payment_attempts`
- **Columns:** `id UUID PK`, `installment_id UUID NOT NULL REFERENCES pmrg.installments(id) ON DELETE RESTRICT`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `provider TEXT NOT NULL CHECK (provider IN ('mock', 'razorpay', 'cashfree', 'manual'))`, `provider_order_id TEXT`, `provider_payment_id TEXT`, `method_type TEXT`, `amount_paise BIGINT NOT NULL CHECK (amount_paise > 0)`, `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`, `status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'pending', 'captured', 'duplicate_captured', 'failed', 'expired', 'cancelled'))`, `is_late BOOLEAN NOT NULL DEFAULT false`, `failure_reason TEXT`, `idempotency_key TEXT NOT NULL`, `raw_metadata JSONB NOT NULL DEFAULT '{}'`, `initiated_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `settled_at TIMESTAMPTZ`.
- **Constraints & Indexes:** Partial unique `UNIQUE (provider, provider_payment_id) WHERE provider_payment_id IS NOT NULL`; `UNIQUE (enrollment_id, idempotency_key)`; index `(provider, provider_order_id)`.

#### 28. `pmrg.refunds`
- **Columns:** `id UUID PK`, `payment_attempt_id UUID NOT NULL REFERENCES pmrg.payment_attempts(id) ON DELETE RESTRICT`, `installment_id UUID NOT NULL REFERENCES pmrg.installments(id) ON DELETE RESTRICT`, `amount_paise BIGINT NOT NULL CHECK (amount_paise > 0)`, `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`, `reason TEXT NOT NULL`, `status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'processing', 'succeeded', 'failed', 'rejected'))`, `provider_refund_id TEXT UNIQUE`, `requested_by UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `approved_by UUID REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `idempotency_key TEXT NOT NULL UNIQUE`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `processed_at TIMESTAMPTZ`.
- **Invariants:** Transactional lock on `installments` guarantees `SUM(active/succeeded refunds) <= installment.paid_paise`.

#### 29. `pmrg.invoice_sequences`
- **Columns:** `fiscal_year TEXT PRIMARY KEY`, `last_seq BIGINT NOT NULL DEFAULT 0 CHECK (last_seq >= 0)`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.

#### 30. `pmrg.stipend_payouts`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `month_number SMALLINT NOT NULL CHECK (month_number BETWEEN 4 AND 6)`, `amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0)`, `currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR')`, `status TEXT NOT NULL DEFAULT 'pending_eligibility' CHECK (status IN ('pending_eligibility', 'scheduled', 'approved', 'processing', 'paid', 'held', 'ineligible'))`, `attendance_bps_verified INT CHECK (attendance_bps_verified IS NULL OR attendance_bps_verified BETWEEN 0 AND 10000)`, `approved_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `payout_reference TEXT`, `payout_method TEXT`, `approved_at TIMESTAMPTZ`, `paid_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (enrollment_id, month_number)`.

#### 31. `pmrg.issued_credentials`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `credential_type TEXT NOT NULL CHECK (credential_type IN ('completion_certificate', 'ppo_offer_letter'))`, `serial_number TEXT NOT NULL UNIQUE`, `status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'issued', 'revoked'))`, `file_id UUID NOT NULL REFERENCES pmrg.stored_files(id) ON DELETE RESTRICT`, `issued_by UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `issued_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `revoked_at TIMESTAMPTZ`, `revoke_reason TEXT`.
- **Constraints:** Partial unique `UNIQUE (enrollment_id, credential_type) WHERE status <> 'revoked'`.

---

### 4.7 Async Infrastructure, Notifications, Audit & DPDP (`email_provisioning_jobs`, `notifications`, `notification_deliveries`, `outbox_events`, `webhook_events`, `idempotency_records`, `audit_logs`, `consent_records`, `privacy_requests`, `contact_inquiries`, `newsletter_subscriptions`)

#### 32. `pmrg.email_provisioning_jobs`
- **Columns:** `id UUID PK`, `enrollment_id UUID NOT NULL REFERENCES pmrg.enrollments(id) ON DELETE RESTRICT`, `user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE RESTRICT`, `requested_email TEXT NOT NULL CHECK (requested_email = lower(trim(requested_email)) AND requested_email LIKE '%@pmrgsolution.com')`, `status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'provisioned', 'failed', 'cancelled'))`, `provider TEXT NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual', 'google_workspace', 'm365', 'mock'))`, `external_request_id TEXT`, `attempts INT NOT NULL DEFAULT 0`, `last_error TEXT`, `assigned_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `provisioned_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** Partial unique `UNIQUE (enrollment_id) WHERE status IN ('pending', 'in_progress', 'provisioned')`.

#### 33. `pmrg.notifications`
- **Columns:** `id UUID PK`, `user_id UUID NOT NULL REFERENCES pmrg.app_users(id) ON DELETE CASCADE`, `category TEXT NOT NULL`, `title TEXT NOT NULL`, `body TEXT NOT NULL`, `action_url TEXT`, `metadata JSONB NOT NULL DEFAULT '{}'`, `read_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Indexes:** `(user_id, created_at DESC)` and `(user_id) WHERE read_at IS NULL`.

#### 34. `pmrg.notification_deliveries`
- **Columns:** `id UUID PK`, `notification_id UUID NOT NULL REFERENCES pmrg.notifications(id) ON DELETE CASCADE`, `channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email'))`, `recipient TEXT NOT NULL`, `status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed'))`, `provider_message_id TEXT`, `attempts INT NOT NULL DEFAULT 0`, `last_error TEXT`, `sent_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (notification_id, channel)`.

#### 35. `pmrg.outbox_events`
- **Columns:** `id UUID PK`, `aggregate_type TEXT NOT NULL`, `aggregate_id UUID NOT NULL`, `event_type TEXT NOT NULL`, `payload JSONB NOT NULL`, `status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'dead_letter'))`, `attempts INT NOT NULL DEFAULT 0`, `max_attempts INT NOT NULL DEFAULT 10`, `next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `locked_by TEXT`, `locked_at TIMESTAMPTZ`, `last_error TEXT`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `processed_at TIMESTAMPTZ`.
- **Indexes:** Partial polling index `(next_attempt_at, created_at) WHERE status = 'pending'`; stale lock index `(locked_at) WHERE status = 'processing'`.

#### 36. `pmrg.webhook_events`
- **Columns:** `id UUID PK`, `provider TEXT NOT NULL`, `external_event_id TEXT NOT NULL`, `event_type TEXT NOT NULL`, `signature_verified BOOLEAN NOT NULL`, `payload_sha256 TEXT NOT NULL`, `payload JSONB NOT NULL`, `status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'ignored_duplicate', 'failed'))`, `processing_error TEXT`, `received_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `processed_at TIMESTAMPTZ`.
- **Constraints:** `UNIQUE (provider, external_event_id)`.

#### 37. `pmrg.idempotency_records`
- **Columns:** `id UUID PK`, `scope TEXT NOT NULL`, `actor_user_id UUID REFERENCES pmrg.app_users(id) ON DELETE CASCADE`, `idempotency_key TEXT NOT NULL`, `request_method TEXT NOT NULL`, `request_path TEXT NOT NULL`, `request_sha256 TEXT NOT NULL`, `response_status SMALLINT`, `response_body JSONB`, `state TEXT NOT NULL DEFAULT 'in_progress' CHECK (state IN ('in_progress', 'completed'))`, `expires_at TIMESTAMPTZ NOT NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Constraints:** `UNIQUE (scope, actor_user_id, idempotency_key)` (use sentinel NIL UUID for unauthenticated scopes like `register` or composite partial indexes); cleanup index `(expires_at)`.

#### 38. `pmrg.audit_logs`
- **Columns:** `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, `occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `actor_user_id UUID`, `actor_role TEXT`, `request_id TEXT`, `ip_address INET`, `user_agent TEXT`, `action TEXT NOT NULL`, `resource_type TEXT NOT NULL`, `resource_id TEXT NOT NULL`, `before_state JSONB`, `after_state JSONB`, `metadata JSONB NOT NULL DEFAULT '{}'`.
- **Indexes:** `(resource_type, resource_id, occurred_at DESC)`, `(actor_user_id, occurred_at DESC)`, `(occurred_at DESC)`.
- **Security:** Append-only (`INSERT` only for `pmrg_app`; `UPDATE`/`DELETE` revoked).

#### 39. `pmrg.consent_records`
- **Columns:** `id UUID PK`, `user_id UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `subject_email TEXT NOT NULL CHECK (subject_email = lower(trim(subject_email)))`, `consent_type TEXT NOT NULL CHECK (consent_type IN ('programme_terms', 'privacy_policy', 'marketing_newsletter', 'cookie_analytics', 'parental_consent'))`, `policy_version TEXT NOT NULL`, `granted BOOLEAN NOT NULL`, `ip_address INET`, `user_agent TEXT`, `recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Security:** Append-only consent ledger (withdrawals insert a new `granted = false` row).

#### 40. `pmrg.privacy_requests`
- **Columns:** `id UUID PK`, `user_id UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `requester_email TEXT NOT NULL CHECK (requester_email = lower(trim(requester_email)))`, `request_type TEXT NOT NULL CHECK (request_type IN ('access', 'correction', 'erasure', 'withdraw_consent', 'grievance'))`, `status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verifying', 'in_progress', 'completed', 'rejected'))`, `details TEXT NOT NULL`, `handled_by UUID REFERENCES pmrg.app_users(id) ON DELETE SET NULL`, `resolution_notes TEXT`, `submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `resolved_at TIMESTAMPTZ`.

#### 41. `pmrg.contact_inquiries`
- **Columns:** `id UUID PK`, `inquiry_type TEXT NOT NULL`, `full_name TEXT NOT NULL`, `email TEXT NOT NULL CHECK (email = lower(trim(email)))`, `phone TEXT NOT NULL`, `organization TEXT NOT NULL`, `role_title TEXT`, `service_interest TEXT NOT NULL`, `message TEXT NOT NULL`, `consent_record_id UUID NOT NULL REFERENCES pmrg.consent_records(id) ON DELETE RESTRICT`, `status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'routed', 'responded', 'closed', 'spam'))`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`.

#### 42. `pmrg.newsletter_subscriptions`
- **Columns:** `id UUID PK`, `email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email)))`, `status TEXT NOT NULL DEFAULT 'pending_confirm' CHECK (status IN ('pending_confirm', 'active', 'unsubscribed'))`, `consent_record_id UUID REFERENCES pmrg.consent_records(id) ON DELETE SET NULL`, `subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `unsubscribed_at TIMESTAMPTZ`.


## Sprint A4 implemented financial storage

Migrations 000006 and 000007 extend the actual v5 admission schema. Versioned programme_payment_fees and a unique payment_obligation per enrolment link the fee, candidate and programme snapshots to the published reservation and selection record. Payment orders use the internal UUID as the merchant reference, with a partial unique index for one non-closed order per obligation. Payment attempts have unique provider payment references. One receipt is allocated per verified attempt and rendered on demand. Refund requests and provider status share a governed refund row. Provider event fingerprints and exception keys are unique. Local simulator evidence is stored separately from real provider evidence.

Money is stored as BIGINT paise. The obligation preserves activation time, deadline, duration and price. Reservation and cohort rows are reused. Payment evidence commits separately from atomic admission application. The application transaction locks cohort, enrolment, reservation and obligation in that order and writes the seat transfer, admission marker, audit and outbox. Each A4 table has RLS and a runtime role policy. Public, anon and authenticated receive no access. The runtime role has no delete grants on finance tables. A4 financial history requires forward remediation once used.
