# High-Level Design (HLD) — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  

---

## 1. End-to-End Domain Flows

This document defines the cross-component interactions between the Next.js frontend, Go modular monolith (`/api/v1`), Supabase Auth, Private Storage, PostgreSQL (`pmrg` schema), and external providers.

---

## 2. Registration & Email Verification (Diagram 5)

**Fixes Baseline Defect:** Existing `/register` creates `localStorage` users with `emailVerified: true` hardcoded (`src/lib/auth-context.tsx:269`) and skips real verification or atomic slot capacity checking.

```mermaid
sequenceDiagram
    actor S as Student Browser
    participant FE as Next.js /register
    participant Go as Go API (/api/v1)
    participant Auth as Supabase Auth
    participant DB as PostgreSQL (pmrg)
    participant Outbox as Outbox / Email

    S->>FE: Fill Step 1 (Name, Personal Email, Phone, Password) + Step 2 (Academics, Tracks, Resume) + Step 3 (Slot + Consent)
    Note over FE,Go: Resume upload uses 2-phase signed URL (/files/upload-init & /complete) before or during Step 2
    FE->>Go: POST /api/v1/auth/register (Idempotency-Key)
    Go->>DB: Check global email uniqueness in pmrg.user_emails (personal & company)
    Go->>DB: Check cohort registration_open & seat policy
    Go->>Auth: Admin Create User (personal email, password, email_confirm=false)
    Auth-->>Go: auth_subject (UUID)
    Go->>DB: BEGIN TX
    Go->>DB: Insert app_users, user_roles(student), user_emails(personal, unverified)
    Go->>DB: Insert student_profiles, enrollments(slot_booked), enrollment_tracks
    Go->>DB: Atomic claim interview_slots (booked_count < capacity) + insert interview_bookings
    Go->>DB: Insert consent_records + audit_logs + outbox_events(EMAIL_VERIFICATION + BOOKING_CONFIRMATION)
    Go->>DB: COMMIT TX
    Go-->>FE: 201 Created (verification_required=true, intern_code)
    Outbox->>S: Send 6-digit OTP / Verification Link
    S->>FE: Enter code on /verify-email
    FE->>Go: POST /api/v1/auth/verify-email
    Go->>Auth: Verify OTP/token
    Auth-->>Go: Verified
    Go->>DB: Set user_emails.verified_at = now(), is_login_enabled = true
    Go-->>FE: 200 OK (Session cookies set / redirect /dashboard)
```

> [!NOTE]
> **Preventing Orphaned Users:** If the database transaction fails after `Auth` user creation, the Go backend issues a compensating delete (`DELETE /admin/users/{id}`) to Supabase Auth and logs a structured alert if cleanup fails. Conversely, slot capacity is checked before calling Supabase Auth to minimize compensation calls.

---

## 3. Interview Booking, Rescheduling & Selection (Diagram 7)

```mermaid
sequenceDiagram
    actor S as Student
    actor A as Admin / HR
    participant Go as Go API
    participant DB as PostgreSQL (pmrg)
    participant Meet as MeetingProvider
    participant Outbox as Outbox Worker

    S->>Go: GET /api/v1/public/slots?cohortId=...
    Go->>DB: Query open days & slots where status='open' and booked_count < capacity
    Go-->>S: Available slots (no PII or other students' identities)

    alt Reschedule Booking
        S->>Go: POST /api/v1/student/slots/reschedule (Idempotency-Key, newSlotId)
        Go->>DB: BEGIN TX
        Go->>DB: Lock current confirmed booking FOR UPDATE & verify cutoff window
        Go->>DB: Lock old & new interview_slots in consistent ID order (deadlock-free)
        Go->>DB: Decrement old slot booked_count; increment new slot booked_count (guard < capacity)
        Go->>DB: Mark old booking rescheduled; insert new confirmed booking
        Go->>DB: Insert outbox_events(BOOKING_RESCHEDULED) + audit_logs
        Go->>DB: COMMIT TX
        Go-->>S: 200 OK (updated booking)
    end

    A->>Go: POST /api/v1/admin/bookings/{id}/meeting-link (MFA AAL2 required)
    Go->>Meet: Create or validate meeting URL
    Meet-->>Go: joinUrl
    Go->>DB: Update interview_bookings.meeting_join_url + outbox_events(MEETING_LINK_ASSIGNED)
    Outbox->>S: Notify in-app + email with meeting link

    A->>Go: POST /api/v1/admin/bookings/{id}/decision (decision: selected | rejected | no_show)
    Go->>DB: BEGIN TX
    Go->>DB: Update booking status + enrollment interaction_status & onboarding_stage
    opt decision == selected
        Go->>DB: Create pricing_snapshot + installments(m1-3 status=due, m4-6 status=upcoming)
        Go->>DB: Insert outbox_events(STUDENT_SELECTED)
    end
    Go->>DB: COMMIT TX
```

---

## 4. Payment Creation & Webhook Reconciliation (Diagram 9)

**Fixes Baseline Defect:** Replaces simulated client-side `PaymentCheckoutModal.tsx` where the frontend invents `PAY_PMRG_*` transaction IDs and immediately unlocks onboarding.

```mermaid
sequenceDiagram
    actor S as Student
    participant FE as Next.js /payments
    participant Go as Go API
    participant DB as PostgreSQL (pmrg)
    participant GW as PaymentGateway
    participant Outbox as Outbox Worker

    S->>FE: Enter optional coupon & click Pay Installment
    FE->>Go: POST /api/v1/student/payments/checkout (Idempotency-Key, installmentId, couponCode?)
    Go->>DB: Verify active session + ownership + installment status IN ('due','overdue')
    Go->>DB: BEGIN TX
    Go->>DB: Check idempotency_records (return cached response if replay)
    Go->>DB: Lock installment FOR UPDATE
    opt Coupon provided
        Go->>DB: Lock coupon FOR UPDATE; verify active/dates/max_redemptions; reserve coupon_redemption
    end
    Go->>DB: Compute authoritative net_amount_paise on server; create payment_attempt(initiated)
    Go->>DB: COMMIT TX
    Go->>GW: Create Gateway Order (amount_paise, receipt=attempt_id)
    GW-->>Go: provider_order_id + checkout_payload
    Go->>DB: Update payment_attempt(pending, provider_order_id) + save idempotency_records
    Go-->>FE: 201 Created (provider_order_id, amount_paise, currency=INR)

    S->>GW: Complete UPI/Card/NetBanking payment in Gateway Checkout
    GW->>Go: POST /api/v1/webhooks/payments/{provider} (HMAC Signature Header)
    Go->>Go: Verify HMAC signature & replay timestamp window
    Go->>DB: BEGIN TX
    Go->>DB: Insert webhook_events (UNIQUE provider, external_event_id) -> ignore if duplicate
    Go->>DB: Lock payment_attempt & installment FOR UPDATE
    alt First Valid Capture (installment != paid)
        Go->>DB: Update payment_attempt -> captured; installment -> paid, paid_at=now()
        Go->>DB: Generate FY sequential invoice number via invoice_sequences
        opt Installment 1
            Go->>DB: Transition enrollment.onboarding_stage -> paid_awaiting_email
            Go->>DB: Insert email_provisioning_jobs(pending) + outbox_events(PAYMENT_RECEIPT, EMAIL_PROVISIONING)
        end
    else Duplicate Capture on Already Paid Installment
        Go->>DB: Mark payment_attempt -> duplicate_captured
        Go->>DB: Insert outbox_events(DUPLICATE_PAYMENT_ALERT) for automated/admin refund review
    end
    Go->>DB: Mark webhook_events -> processed + insert audit_logs
    Go->>DB: COMMIT TX
    Outbox->>S: Send receipt notification & invoice email
```

---

## 5. Company Email Provisioning (Diagram 10)

```mermaid
sequenceDiagram
    participant Outbox as Outbox Worker
    participant DB as PostgreSQL (pmrg)
    actor Admin as Admin / IT Operator
    participant EmailProv as Mailbox Provider / Manual IT
    actor Student as Student

    Note over Outbox,DB: Triggered after Installment 1 payment captured (stage = paid_awaiting_email)
    Outbox->>DB: Poll pending email_provisioning_jobs
    alt Automated Workspace Provider Configured
        Outbox->>EmailProv: Provision user@pmrgsolution.com
        EmailProv-->>Outbox: Provisioned
    else Manual IT Provisioning Mode (Default)
        Outbox->>Admin: Notify Admin queue ("Needs Company Email")
        Admin->>DB: POST /api/v1/admin/students/{id}/company-email (MFA AAL2)
    end
    Note over DB: Inside Single TX:
    DB->>DB: Validate email ends with @pmrgsolution.com & globally absent from pmrg.user_emails
    DB->>DB: Insert pmrg.user_emails (email_type='company', is_login_enabled=true, verified_at=now())
    DB->>DB: Update email_provisioning_jobs -> provisioned
    DB->>DB: Update enrollments.onboarding_stage -> onboarded, onboarded_at=now()
    DB->>DB: Unlock initial foundation milestones (in_progress)
    DB->>DB: Insert outbox_events(PORTAL_UNLOCKED_EMAIL) + audit_logs
    Outbox->>Student: Email & In-App Notification: "Company email active & full portal unlocked"
```

---

## 6. File Upload & Malware Scanning (Diagram 11)

**Invariant:** No file is ever downloadable or previewable unless `upload_status = 'uploaded'` AND `scan_status = 'clean'`. `SUPABASE_SERVICE_ROLE_KEY` never leaves the Go backend.

```mermaid
sequenceDiagram
    actor U as Authenticated User / Applicant
    participant FE as Next.js Client
    participant Go as Go API
    participant DB as PostgreSQL (pmrg)
    participant Store as Supabase Private Bucket
    participant Worker as Scan Worker + ClamAV

    U->>FE: Choose Resume (PDF/DOCX <= 5 MB)
    FE->>Go: POST /api/v1/files/upload-init (purpose=resume, filename, declaredMime, sizeBytes)
    Go->>Go: Validate allowed purpose, extension, MIME, and max size
    Go->>DB: Insert stored_files (upload_status=initiated, scan_status=pending, upload_expires_at=+10m)
    Go->>Store: POST /storage/v1/object/upload/sign/{bucket}/{key} (Service Role Key)
    Store-->>Go: signedUploadUrl (short-lived)
    Go-->>FE: 201 Created (fileId, signedUploadUrl, expiresAt)

    FE->>Store: PUT binary directly to signedUploadUrl
    Store-->>FE: 200 OK
    FE->>Go: POST /api/v1/files/{fileId}/complete
    Go->>DB: Verify owner & upload_status == initiated & not expired
    Go->>Store: Verify object exists in bucket & check actual byte size + magic header
    Go->>DB: Update upload_status=uploaded + enqueue outbox_events(SCAN_FILE)
    Go-->>FE: 202 Accepted (scan_status=pending)

    Worker->>Store: Download object bytes into isolated temp buffer/stream (Service Role Key)
    Worker->>Worker: Run ClamAV INSTREAM scan
    alt Clean
        Worker->>DB: Update stored_files.scan_status = clean, scanned_at = now()
    else Infected
        Worker->>DB: Update stored_files.scan_status = infected, scan_detail = signature
        Worker->>Store: Delete or move object to quarantine prefix; emit security audit log
    end

    Note over U,Store: Later Download Request (Owner or Authorized Admin/HR/Mentor)
    U->>Go: GET /api/v1/files/{fileId}/download-url
    Go->>DB: Verify RBAC/Ownership AND upload_status='uploaded' AND scan_status='clean'
    Go->>Store: POST /storage/v1/object/sign/{bucket}/{key} (expiresIn=60s)
    Store-->>Go: signedDownloadUrl
    Go-->>U: 200 OK (signedDownloadUrl, expiresAt)
```

---

## 7. Stipend Approval & Payout (Diagram 13)

**Fixes Baseline Defect:** Replaces shared component-level `stipendPaidMap` (`src/app/admin/page.tsx:222`) with per-enrollment, per-month database records gated by eligibility checks.

```mermaid
sequenceDiagram
    actor HR as HR / Admin (MFA AAL2)
    participant Go as Go API
    participant DB as PostgreSQL (pmrg)
    participant Outbox as Outbox Worker
    actor S as Student

    Note over DB: Month-3 finalization creates stipend_payouts rows for Months 4, 5, 6 when pathway = ppo
    HR->>Go: POST /api/v1/admin/stipends/{stipendId}/approve (Idempotency-Key)
    Go->>DB: BEGIN TX
    Go->>DB: Lock stipend_payouts + enrollment + installment 2 + student_profile
    Go->>Go: Verify pathway == 'ppo', attendance >= cohort.min_attendance_bps, Installment 2 status == 'paid', payout details present
    Go->>DB: Update stipend_payouts -> status = approved, approved_by, approved_at
    Go->>DB: Insert audit_logs
    Go->>DB: COMMIT TX

    HR->>Go: POST /api/v1/admin/stipends/{stipendId}/mark-paid (payoutReference, payoutMethod, Idempotency-Key)
    Go->>DB: BEGIN TX
    Go->>DB: Verify status == approved
    Go->>DB: Update stipend_payouts -> status = paid, payout_reference, paid_at
    Go->>DB: Insert outbox_events(STIPEND_PAID_NOTIFICATION) + audit_logs
    Go->>DB: COMMIT TX
    Outbox->>S: Notify student & update Payments & Stipend Tracker
```
