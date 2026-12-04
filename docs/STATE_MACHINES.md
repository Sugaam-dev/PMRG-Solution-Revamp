# State Machines & Lifecycle Transitions — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  
All state transitions are enforced **exclusively on the Go backend** inside PostgreSQL transactions and checked via `CHECK` constraints + precondition guards.

---

## 1. Enrollment & Onboarding Lifecycle (`pmrg.enrollments.onboarding_stage`)

### Diagram 8: Selection and Onboarding

```mermaid
stateDiagram-v2
    [*] --> registered_unverified : POST /auth/register
    registered_unverified --> slot_booked : Email verified + slot confirmed
    slot_booked --> selected : Admin/HR approves interaction
    slot_booked --> rejected : Admin/HR rejects after interaction or no-show policy
    selected --> paid_awaiting_email : Installment 1 captured (webhook / admin verify)
    selected --> withdrawn : Student withdraws or selection window expires
    paid_awaiting_email --> onboarded : Company email provisioned & verified
    onboarded --> completed : 6 months finished & exit checks passed
    onboarded --> suspended : Overdue Installment 2 or disciplinary hold
    suspended --> onboarded : Hold resolved / overdue paid
    onboarded --> withdrawn : Student withdraws mid-programme
    suspended --> withdrawn : Timeout / permanent withdrawal
```

### Portal Access Gating Matrix
- `registered_unverified` (email unverified): `/verify-email` only.
- **Sprint A1 Verified Candidate (`application_status = draft | submitted`):** `/student/profile` (create/read/update permitted profile fields), `/student/applications` (create/update draft, select tracks, upload documents, submit), `/student/registration` (read own registration/application details), `/files/*` (resume upload/download).
- `slot_booked`: `/dashboard` (slot card + meeting link + notification inbox); `/performance`, `/payments` locked (`403 ONBOARDING_STAGE_LOCKED`).
- `selected`: `/dashboard` + `/payments` (post-selection payment unlocked).
- `paid_awaiting_email`: `/dashboard` + `/payments` (receipt available); post-admission portal features remain locked until `@pmrgsolution.com` email is active (`BIZ-14`).
- `onboarded`: Full portal access (`/dashboard`, `/profile`, `/performance`, `/payments`, work logs, appeals).
- `suspended`: Read-only access to `/payments` & `/dashboard` suspension notice; mutations and stipend disbursements blocked.

### Application Lifecycle (`pmrg.enrollments.application_status`) — Sprint A1
- `draft`: Created by verified candidate; editable (`PATCH /api/v1/student/applications/{applicationId}`), track selections mutable, does **not** consume cohort seats.
- `submitted`: Atomically transitions from `draft` (`POST /api/v1/student/applications/{applicationId}/submit`) after verifying 18+ eligibility, complete profile, `1 <= tracks <= max_tracks_selectable`, and `uploaded + clean` required resume document. Immutable to candidate after submission; does **not** consume cohort seats.
- `under_review` / `withdrawn`: Administrative review or candidate withdrawal states.

---

## 2. Interview Booking Lifecycle (`pmrg.interview_bookings.status`)

| Current State | Event / Trigger | Next State | Slot Counter Effect | Actor |
| :--- | :--- | :--- | :--- | :--- |
| `(none)` | Book open slot | `confirmed` | `booked_count + 1` | Student / Admin |
| `confirmed` | Student/Admin reschedules | Old: `rescheduled`, New: `confirmed` | Old `booked_count - 1`, New `booked_count + 1` | Student (within cutoff) / Admin |
| `confirmed` | Student/Admin cancels | `cancelled` | `booked_count - 1` | Student / Admin |
| `confirmed` | Interaction conducted & decision recorded | `completed` | No counter decrement (historical slot used) | Admin / HR |
| `confirmed` | Candidate fails to attend | `no_show` | No counter decrement | Admin / HR |

---

## 3. Financial State Machines

### 3.1 Installment Status (`pmrg.installments.status`)
```text
upcoming ──(selection / month trigger)──> due ──(checkout started)──> processing
                                           │                            │
                                           ▼                            ▼ (webhook captured)
                                        overdue ─────────────────────> paid ──(partial refund)──> partially_refunded ──(remaining refunded)──> refunded
```
- **Waiver Path:** `upcoming | due | overdue -> waived` (Admin only with MFA + audit reason, e.g. 100% scholarship/coupon).
- **Late Payment Handling:** `overdue -> paid` marks `payment_attempts.is_late = true` and notifies Admin if enrollment was `suspended` so portal access can be reinstated.

### 3.2 Payment Attempt (`pmrg.payment_attempts.status`)
- `initiated -> pending` (gateway order created) -> `captured` (first valid capture) OR `duplicate_captured` (capture webhook arrives when installment is already `paid`!) OR `failed` / `expired` / `cancelled`.

### 3.3 Refund (`pmrg.refunds.status`)
- `requested -> approved -> processing -> succeeded | failed` (or `requested -> rejected`).
- Invariant: `SUM(amount_paise WHERE status IN ('requested','approved','processing','succeeded')) <= installment.paid_paise`.

---

## 4. File Upload & Malware Scanning (Two Independent State Machines)

File lifecycle separates **upload transport state** from **malware inspection state** so a file can never skip scanning:

- **Upload State (`upload_status`):** `initiated -> uploaded` (via `/complete` verified against Supabase Storage) OR `initiated -> expired` (background cleanup after `upload_expires_at`) OR `uploaded -> deleted`.
- **Scan State (`scan_status`):** `pending -> scanning -> clean | infected | scan_failed`.
- **Download Rule:** Signed download URL generation strictly requires `upload_status == 'uploaded' AND scan_status == 'clean'`.

---

## 5. Month-3 Evaluation & Pathway Selection (Diagram 12)

```mermaid
stateDiagram-v2
    [*] --> draft : Mentor/HR creates evaluation
    draft --> submitted : All rubric criteria scored
    submitted --> finalized : Admin/HR finalizes (checks cutoff & attendance)

    finalized --> appealed : Student submits appeal within appeal window
    appealed --> finalized : HR/Admin resolves appeal (upheld / adjusted / rejected)

    state finalized {
        [*] --> evaluate_gate
        evaluate_gate --> ppo_pathway : total_score >= cutoff AND attendance >= min_att AND conduct_ok
        evaluate_gate --> improvement_pathway : below cutoff or attendance shortfall
    }
```

### Pathway Downstream Effects
- Entering `ppo`: `enrollments.pathway = 'ppo'`, `enrollments.ppo_status = 'shortlisted'`, creates `pmrg.stipend_payouts` for Months `4, 5, 6` in `scheduled` (or `pending_eligibility` pending Installment 2 verification).
- Entering `improvement`: `enrollments.pathway = 'improvement'`, creates/schedules optional Month-5/6 reassessment milestones (pending `BIZ-10`).

---

## 6. Email Provisioning, Stipends, Credentials & Outbox

- **Email Provisioning (`email_provisioning_jobs.status`):** `pending -> in_progress -> provisioned | failed | cancelled`. Only `provisioned` inserts verified `user_emails(company)` and transitions `paid_awaiting_email -> onboarded`.
- **Stipend Payout (`stipend_payouts.status`):** `pending_eligibility -> scheduled -> approved -> processing -> paid` (or `-> held` / `-> ineligible` if attendance drops or Installment 2 is unpaid).
- **Issued Credentials (`issued_credentials.status`):** `pending -> issued -> revoked` (separate records for `completion_certificate` and `ppo_offer_letter`).
- **Transactional Outbox (`outbox_events.status`):** `pending -> processing -> completed` (or retry with exponential backoff back to `pending` until `attempts >= max_attempts -> dead_letter`).


## Sprint A4 admission finance transitions

| Source to target | Evidence and transactional effect | Replay or failure |
| --- | --- | --- |
| Unavailable to payable | Admin aal2, selected submitted application, valid reserved seat, active fee, configured duration and enabled provider. Persist obligation, reservation deadline, audit and notifications together. | Same obligation and deadline are returned on replay. Missing preconditions leave both rows unchanged. |
| Payable to creating to active | Owned checkout locks admission and obligation and stages the merchant order. Provider lookup and create occur after commit with a durable UUID and lease. | Unknown outcomes keep the stable UUID. No concurrent replacement is staged. |
| Active to verification pending or failed attempt | Authenticated provider retrieval persists the unique attempt. No admission mutation. | A failed attempt can be retried using an active order. A pending attempt prevents opening another checkout while unresolved. |
| Verified charge to admission completed | Exact INR amount, correct provider order, timely provider completion and consistent reservation. Transfer one seat and atomically record admission, audit and notification. | Same attempt is a no-op on replay. Transaction failure preserves separately committed financial evidence for reconciliation. |
| Verified charge to review | Mismatches, missing completion time, late charge, duplicate charge or invalid reservation enter reconciliation. | Audit-visible evidence remains. Expiry preserves the reserved seat and blocks checkout. |
| Refund requested to approved to processing | Admin records reason and sufficient verified balance. Approval and execution require the explicit synthetic full-refund policy. | Approval is a one-way transition. Execution uses the same refund ID for recovery. |
| Processing to verified or failed | Provider refund lookup must match the approved ID, original payment, currency and amount. | Duplicate confirmations are harmless. Verified outcome leaves the existing receipt, original payment and confirmed seat intact. |
