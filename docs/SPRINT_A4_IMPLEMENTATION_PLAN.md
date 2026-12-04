# Sprint A4 implementation plan

The local database was inspected before changes. Migration 5 is clean and both existing reserved seats have null deadlines. Admission continues to use the existing enrolment, selection, reservation, and cohort rows. Sprint A4 authorizes edits to the internship portals.

| Requirement | Implementation target and evidence |
| --- | --- |
| Fee, availability, eligibility and expiry (§§5, 9–12, 22) | Migration 6 and sqlc queries. Versioned programme fee. Explicit admin activation per enrolment. Read-only status APIs. Preserve existing reservations. Verify fresh and v5 upgrade. |
| Provider, order, attempt, retry and webhook (§§7, 13–19, 23) | Payment service and typed Cashfree v2026-01-01 adapter. Local simulator behind synthetic environment validation, admin MFA, and separate harness token. Commit stable mutation IDs before provider calls. Reconcile from authenticated provider reads. Verify signed raw bodies and unique event/attempt identities. |
| Financial application (§§20–21, 35–36) | Use cohort → enrolment → reservation → obligation lock order, consistent with A3. Persist provider evidence before attempting admission. Confirm the seat, admission marker, audit and notifications in a single transaction. Test duplicate and late success and failure rollback. |
| Refunds and receipts (§§24–25) | Protect the verified original payment with row locking when allocating refund balance. Real provider refund calls remain disabled. Persist immutable receipt data and serve PDF behind ownership checks. |
| Notifications and A3 verification (§§6, 26, 41–43) | Reuse notification and outbox tables. Deliver after commit. Review interviewer assignment, auth limits, and advisories. Verify backend, local PostgreSQL, browser, and corporate public pages separately. |
| Portal and API (§§27–34, 37–40) | Candidate payments and dashboard, admin settings, candidate details and payment search. Reuse auth context, same-origin API and existing portal styles. Document route permissions and financial effects in OpenAPI and handover. |

Fee lock-in at explicit activation is the provisional production policy described in the sprint brief. Production amount, tax treatment, late-payment disposition, seat release, fee lock-in sign-off, and refund eligibility, window, amount and admission consequences remain open. Preserve BIZ, FE and ARCH tracking IDs.
