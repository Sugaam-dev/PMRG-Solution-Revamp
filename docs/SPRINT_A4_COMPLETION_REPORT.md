# Sprint A4 completion report · 5 December 2026

## Executive summary

Sprint A4 implements post-selection admission payments in the Go modular monolith, PostgreSQL, and the existing internship portals. Administrators configure a versioned programme fee and explicitly activate a candidate’s payment window. Candidates can open or resume an owned checkout, verify the provider result, and download a private receipt. The verified charge and admission application are distinct records. Admission applies a timely, exact INR charge once, with a single reserved-to-confirmed seat transfer. The synthetic provider covers local checkout and refund verification. The Cashfree adapter was verified with official documentation and HTTP fixtures.

The business decisions are recorded in the [BRD](BRD.md) and [decision log](DECISION_LOG.md). Requirements map to modules and evidence in the [implementation plan](SPRINT_A4_IMPLEMENTATION_PLAN.md). The [API contract](API_CONTRACTS.md), [OpenAPI spec](../backend/api/openapi.yaml), [schema inventory](DATABASE_SCHEMA.md), [financial transitions](STATE_MACHINES.md), and [portal handover](INTEGRATION_HANDOVER.md) describe the delivered interfaces.

## Implementation traceability

| Area | Implementation |
| --- | --- |
| Fee configuration | `payments/service.go` and `programme_payment_fees`. Positive INR paise and an explicit active flag. A change appends history and leaves existing obligations intact. |
| Eligibility and deadlines | Explicit admin activation per enrolment after final selection. The current fee and cohort duration are locked at activation. Unconfigured and pre-activation reservations have no payable amount or deadline. |
| Orders and retries | PostgreSQL allows one non-closed order per obligation. Go stages a stable merchant UUID and uses a short lease before create. It looks up an existing provider order before retrying after ambiguity. After a failed attempt it reuses an active order. A pending attempt blocks another checkout. |
| Cashfree adapter | `provider.go` pins `2026-01-01`. HTTP fixtures cover credentials and idempotency headers, exact integer/decimal conversion, order and attempt reads, timeouts and refund operations. See the [official contract checklist](CASHFREE_INTEGRATION_CHECKLIST.md). |
| Local mock | `mock.go` stores synthetic provider evidence separately and emits signed provider-style events. Startup rejects hosted configuration and requires local auth, storage and a local DB. Checkout requires ownership, CSRF and an independent control token. |
| Webhooks and reconciliation | Verify HMAC over timestamp and raw body before parsing. Bound body size, reject stale signatures, persist dedupe hash, and retrieve authenticated provider state before changing finance tables. Browser and admin reconciliation use the same processing path as webhook and background recovery. |
| Seat confirmation | Lock cohort, enrolment, reservation and obligation. Admission, capacity counters, application marker, audit and notifications commit together. A verified charge survives a failed admission transaction for later recovery. |
| Expiry and late payment | Expired windows block checkout and retries and preserve the seat. Apply completion time from provider evidence. Persist late, mismatched and duplicate charges for administrative reconciliation. |
| Refunds | Request, approval, execution and provider confirmation are separate operations. Balance allocation serializes on the verified attempt. Only the explicit local full-refund policy can execute. Refunds preserve the original charge, receipt and admission. |
| Receipts and notifications | An immutable receipt identity per verified INR attempt with a known completion time. Authorized PDF generation uses the saved candidate, programme and provider details. Outbox events and in-app notifications commit with their business effects. |
| Portal and metrics | Candidate `/payments` and `/dashboard`, admin `/admin/settings`, `/admin/payments` and registration detail. Admin search uses programme, cohort, status, time range and bounded results. PostgreSQL calculates distinct admissions and verified gross, refunds and net paise. |

The payment module reuses Chi routing, existing identity, RBAC, MFA and CSRF middleware, A3 selection and reservation records, cohort counter constraints, standard API errors, append-only audit, notifications and outbox. Runtime finance access remains through `pmrg_app`. Migrations 000006 and 000007 add nine RLS-protected payment tables, indexes, constraints and recovery scheduling columns. The local deployment migrated from v5 to v7 with both pre-existing reservations preserved and their deadline fields unset. The local database contained 33 tables in the `pmrg` schema including the migration ledger.

## Financial authorization

| Principal | Authorized operations |
| --- | --- |
| Student | Read own applications’ payment details, initiate and reconcile an owned checkout, download own receipts, and view permitted refund outcomes. |
| Admin with aal2 | Read finance data, manage programme fee versions, activate payment, reconcile with a reason, and record governed refund requests. Approval and execution are limited to the synthetic local policy. |
| HR, mentor or interviewer | Financial access is denied. Interview completion and evaluation require the assigned interviewer. Final selection requires admin with aal2. |
| Provider | Signed payment and merchant refund events only. The backend verifies the resulting provider evidence. |
| Local test operator | Synthetic outcomes require both the appropriate authenticated principal and the separate control token. |

## Payment provider architecture

```mermaid
flowchart LR
  Portal[Next.js internship portals] --> API[Go payment API]
  API --> DB[(PostgreSQL pmrg)]
  API --> Adapter[Cashfree REST adapter]
  API --> Simulator[Isolated local simulator]
  Adapter --> CF[Cashfree Payment Gateway]
  CF -->|Signed webhook| API
  Simulator -->|Signed synthetic event| API
  DB --> Worker[Reconciliation and outbox loops]
  Worker --> API
  Worker --> Mailpit[Local Mailpit]
```

## Candidate checkout

```mermaid
sequenceDiagram
  participant A as Admin
  participant C as Candidate
  participant G as Go API
  participant D as PostgreSQL
  participant P as Configured provider
  A->>G: Activate selected reservation
  G->>D: Commit fee and deadline snapshot
  C->>G: Checkout owned enrolment
  G->>D: Stage stable merchant order
  G->>P: Get or create using stable identifier
  P-->>G: Order state and checkout session
  G-->>C: Checkout details
  C->>P: Hosted or local synthetic checkout
  C->>G: Refresh authoritative state
```

## Webhook verification

```mermaid
sequenceDiagram
  participant P as Provider
  participant G as Go API
  participant D as PostgreSQL
  P->>G: Timestamp, signature, raw event
  G->>G: Bound body and verify HMAC and freshness
  G->>D: Persist event fingerprint
  G->>P: Get order and attempts or refund
  P-->>G: Authenticated provider evidence
  G->>D: Persist evidence and apply permitted effects
  G-->>P: Acknowledge processed event
```

## Provider reconciliation

```mermaid
sequenceDiagram
  participant A as Admin or scheduled worker
  participant G as Payment module
  participant P as Provider
  participant D as PostgreSQL
  A->>G: Reconcile one order or pending event
  G->>P: Get order and all attempts
  P-->>G: Provider states and completion times
  G->>D: Upsert attempts and record disagreements
  G->>D: Apply eligible evidence or preserve exception
```

## Atomic seat confirmation

```mermaid
flowchart TD
  V[Commit verified provider evidence] --> L[Lock cohort, enrolment, reservation, obligation]
  L --> E{Eligible and timely exact INR charge?}
  E -->|Yes| C[Confirm reservation and move one seat]
  C --> A[Record admission, audit and outbox]
  A --> T[Commit together]
  E -->|Review| R[Record exception and preserve financial evidence]
  A -->|Transaction error| R
```

## Payment state transitions

```mermaid
stateDiagram-v2
  [*] --> Unavailable
  Unavailable --> Payable: Admin activates
  Payable --> Creating: Candidate initiates
  Creating --> Active: Provider order obtained
  Creating --> Review: Provider outcome uncertain
  Active --> Active: Failed attempt permits retry
  Active --> Pending: Provider pending
  Active --> Verified: Authenticated success
  Pending --> Verified: Authenticated success
  Pending --> Active: Failed attempt
  Payable --> Expired: Deadline elapsed
  Active --> Expired: Deadline elapsed
  Verified --> Confirmed: Timely exact payment and valid reservation
  Verified --> Review: Late or inconsistent evidence
```

## Refund approval and execution

```mermaid
sequenceDiagram
  participant A as Admin with aal2
  participant G as Go API
  participant D as PostgreSQL
  participant P as Local provider
  A->>G: Request against verified charge with reason
  G->>D: Lock original attempt and allocate balance
  A->>G: Approve under enabled synthetic full policy
  G->>D: Persist approval and policy
  A->>G: Execute approved refund
  G->>D: Claim stable refund identifier
  G->>P: Create or retrieve same refund
  P-->>G: Synthetic refund outcome event
  G->>P: Retrieve authoritative refund state
  G->>D: Persist verified outcome and notify
```

## A3 gaps and release constraints

- **Interviewer authorization.** Completion and evaluation require the recorded assignment. Added cross-interviewer and unassigned-admin regression assertions. Final selection retains its admin-only route.
- **Outbox.** Replaced one-shot SMTP delivery with an after-commit lease and bounded retry loop. Local Mailpit recipients come from the existing user records. Leases survive application restart, failed delivery is visible and exhausted events dead-letter. External delivery can repeat if SMTP accepts a message before the completion marker commits.
- **Authentication limits.** Rates above 10 requests per minute require synthetic auth and a local development/test database. The browser run uses a local limit of 120.
- **Interview configuration.** A3 records the 30-minute default and its discrete duration options, one-seat slots and online manual links. The current evaluation scale is 0–100 with `recommend_select`, `recommend_reject`, and `on_hold`. Production rubrics, provider allowlist, visibility and expiry policy remain open under BIZ-04/BIZ-09. The candidate’s confirmed booking is the existing meeting-link visibility boundary.
- **Frontend dependency audit.** Before the update, `npm audit --omit=dev --json` reported one critical package entry for direct Next.js 14.2.35 and one high entry for Next’s nested PostCSS 8.4.31. PostCSS advisories included [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q), [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849), [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) and [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93). The 8.5.34 override resolved the PostCSS production entry. Application CSS is compiled from repository source and the portal does not process visitor-supplied CSS.
- **Next.js release blocker.** 14.2.35 is the latest published 14.x patch, and [14.x is unsupported](https://nextjs.org/support-policy). The remaining entry includes App Router Server Component DoS [GHSA-q4gf-8mx6-v5v3](https://github.com/vercel/next.js/security/advisories/GHSA-q4gf-8mx6-v5v3), SVG image optimization [GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw), and [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4). The app uses App Router and a same-origin rewrite. Its Next config does not enable SVG image optimization or remote image patterns. The registry proposed 16.5.0 as a major upgrade. Approval is required to select a supported release that clears the entire audit and to validate React compatibility, routing, rewrites, production builds and public/internship E2E.
- **Secret scan.** Gitleaks identified the existing corporate contact finding at `src/app/contact/ContactForm.tsx:16`, rule `generic-api-key`, identifier `WEB3FORMS_ACCESS_KEY`. Its value was redacted from evidence. The corporate source was preserved.
- **Hosted dependencies.** Supabase Auth, Storage, hosted grants/RLS and production malware scanning remain unverified. Cashfree sandbox and production are unverified. A4 made no hosted changes or real charges/refunds.

| Advisory affecting the installed Next.js version | Published fixes | Application exposure reviewed |
| --- | --- | --- |
| [GHSA-2xp9-vwfh-vxw4](https://github.com/vercel/next.js/security/advisories/GHSA-2xp9-vwfh-vxw4) | 15.5.24 and 16.3.3 | AVIF handling in the image optimizer. Deployment behavior depends on the runtime image stack. |
| [GHSA-2464-fhr4-w9xw](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw) | 15.5.28 and 16.4.1 | SVG image optimization on glibc Linux. The repo does not enable the SVG optimizer setting. |
| [GHSA-q4gf-8mx6-v5v3](https://github.com/vercel/next.js/security/advisories/GHSA-q4gf-8mx6-v5v3), [GHSA-8h8q-6873-q5fj](https://github.com/vercel/next.js/security/advisories/GHSA-8h8q-6873-q5fj) | 15.5.15 and 16.2.3, then 15.5.16 and 16.2.5 | Server Component availability. The site uses App Router. |
| [GHSA-p3m5-59mp-jv5r](https://github.com/vercel/next.js/security/advisories/GHSA-p3m5-59mp-jv5r) | 15.5.28 and 16.4.1 | Targets Server Actions. Sprint A4 mutations use the Go API. |

These published versions apply to individual advisories. Test the selected supported version against the complete current advisory set before changing production dependencies.

## Verification evidence

| Check | Observed result |
| --- | --- |
| Go format, module integrity, vet and build | A4 Go sources formatted. `go mod verify`, `go vet ./...` and `go build ./...` passed. |
| Go unit and HTTP contracts | **36 named top-level tests and 71 named subtests passed** across eight test-bearing packages. Zero named failures or skips. Cashfree fixture tests cover REST order and refund shapes, stable IDs, timeout behavior, raw-body signatures, decimal precision and PDF rendering. Supabase fixture tests exercised contracts locally. |
| PostgreSQL Testcontainers | **Seven named top-level tests and five named subtests passed** in one integration package. Zero named failures or skips. The suite verified a fresh install, foundation permissions, identity, registration, A3 selection, and A4 finance. |
| Linux Docker CGO race detector | **43 named top-level tests and 76 named subtests passed** across nine test-bearing packages. Zero named failures or skips. The run used Go 1.26.11 and a disposable PostgreSQL database. |
| Go dependency security | `govulncheck ./...` reported no vulnerabilities on the Go module graph it analyzed. |
| Frontend installation and compilation | `npm ci --no-audit`, `tsc --noEmit`, `npm run lint`, and `npm run build` passed. The production build generated 48 static pages. |
| Playwright against production Next.js | **Five passed, zero failed, zero skipped.** This includes two public-route checks, A2.1 registration and document integration, A3 interview and selection, and the A4 synthetic payment session. An additional targeted A4 run passed while capturing final evidence. |
| OpenAPI | Redocly minimal validation passed. It reported three path-pattern warnings where receipt routes overlap templated enrolment routes. Chi prioritizes static segments and handlers parse UUIDs. Receipt access is covered in the integration suite. |
| PostgreSQL local grants | Nine finance tables, nine with RLS enabled, zero runtime DELETE grants. Migration 7 reported clean. |
| Gitleaks | One existing corporate contact finding, with value redacted. |
| Git whitespace check | `git diff --check` exited successfully. Git reported existing LF/CRLF conversion notices. |

The A4 PostgreSQL test is `TestSprintA4_PaymentsAdmissionAndSyntheticRefund`. Its five named subtests are:

- `eligibility_activation_and_snapshot` verifies role, MFA, CSRF, ownership, missing fee, invalid fee, rejection and unchanged activation snapshots.
- `concurrent_checkout_reconciliation_and_receipt` verifies one logical order under concurrent requests, recovery of an order already created by the provider, failed attempt retry, webhook/reconciliation races, one seat, and receipt ownership.
- `concurrent_refund_balance_and_verified_outcome` verifies serialized allocation, approval and execution preconditions, repeat execution and event handling, and a preserved confirmed seat.
- `late_payment_preserves_reserved_seat` verifies expired initiation, recorded late financial evidence, a preserved reservation, and rejection of a refund without an approved applicable policy.
- `admission_rolls_back_when_outbox_fails` injects an outbox insert failure. The verified charge and receipt persist while the reservation, enrolment and capacity updates roll back. Reconciliation subsequently applies the admission once.

### Browser and persistence evidence

The Windows run used Go 1.26.11, Node 22.18.0, npm 10.9.3, Chromium, PostgreSQL 16 and the loopback production Next.js build. The A4 browser verified missing fee, explicit activation, a ₹125.09 mock checkout, confirmed reservation, refusal of another checkout, receipt download after reload, administrative refund approval and execution, candidate refund visibility, and candidate denial from the administration page. The candidate payment layout was exercised at 390 pixels. Public homepage, Solutions, Platforms, Industries, Company About and Contact returned HTTP 200 and retained the shared navigation and footer. Corporate source and contact form were preserved.

At the full-suite database checkpoint, direct SQL and the authenticated admin endpoint agreed on 25,018 gross paise, 12,509 refunded paise, 12,509 net paise, five reserved seats and two confirmed seats across local cohorts. PostgreSQL held two activated obligations, two orders, two verified attempts, two receipts and one verified refund. Three provider event fingerprints were processed. Seven payment outbox deliveries were completed in Mailpit. The tested paid enrolments had zero onboarding timestamps. These are synthetic local values.

The final [candidate mobile capture](../test-results/sprint-a4/candidate-payment-mobile.png) and [administrative refund capture](../test-results/sprint-a4/admin-verified-refund.png) show the isolated workflow. The [synthetic PDF receipt](../test-results/sprint-a4/synthetic-payment-receipt.pdf) was rendered for visual review. Text extraction confirmed a single page, the required references and verified amount of INR 125.09.

### Verification limits

Expired windows, late payments, duplicate events, concurrency, refund policy refusal and admission transaction rollback were covered against PostgreSQL. Individual browser tests for pending and missing-webhook reconciliation, provider outages, timed-out sessions, PDF failure and refund failure were outside the passing browser evidence. Individual transaction fault injection at each seat, enrolment, payment and audit write and a bounded SMTP restart/failure test remain outstanding. The local fault-injection check covered the outbox write inside the same admission transaction. Hosted approval and Cashfree merchant evidence remain release prerequisites.

## Local demonstration

Run in PowerShell from the repository root. Use the local Docker runtime DSN from `backend/.env.example` with the development database and runtime role. Use a fresh synthetic test-control token entered interactively and pass the same token to Playwright. The Go API loop sends transactional notifications to local Mailpit.

```powershell
docker compose -f backend/docker-compose.yml up -d
& ./backend/scripts/migrate.ps1 up
& ./backend/scripts/migrate.ps1 version

# Terminal 1 at the repository root
$env:APP_ENV = 'local'
$env:HTTP_HOST = '127.0.0.1'
$env:HTTP_PORT = '18085'
$env:DATABASE_URL = Read-Host 'Local pmrg_app DSN for pmrg_dev'
$env:AUTH_PROVIDER = 'local_test'
$env:LOCAL_DEV_SEED_USERS = 'true'
$env:STORAGE_PROVIDER = 'local'
$env:FILE_SCANNER = 'local_test'
$env:EMAIL_ENABLED = 'true'
$env:SMTP_SECURITY = 'none'
$env:SMTP_AUTH_METHOD = 'none'
$env:SMTP_FROM_EMAIL = 'noreply@pmrg.test'
$env:SMTP_HOST = '127.0.0.1'
$env:SMTP_PORT = '1025'
$env:CORS_ALLOWED_ORIGINS = 'http://127.0.0.1:3104'
$env:AUTH_RATE_LIMIT_PER_MIN = '120'
$env:PAYMENT_PROVIDER = 'local_mock'
$env:PAYMENT_MOCK_CONTROL = Read-Host 'Synthetic local control token of at least 32 characters'
$env:PAYMENT_SYNTHETIC_REFUNDS = 'true'
Set-Location backend
go run ./cmd/api

# Terminal 2 at the repository root
$env:BACKEND_API_ORIGIN = 'http://127.0.0.1:18085'
npm.cmd ci
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3104

# Terminal 3 at the repository root
Push-Location backend
go test -v -count=1 ./...
go test -v -tags=integration -count=1 ./tests/integration/...
Pop-Location
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:3104'
$env:PLAYWRIGHT_PAYMENT_MOCK_CONTROL = Read-Host 'Same synthetic local control token'
$env:E2E_SCREENSHOT_DIR = Join-Path $env:TEMP 'pmrg-sprint-a4-screenshots'
npx.cmd playwright test
Start-Process 'http://127.0.0.1:3104/payments'
Start-Process 'http://127.0.0.1:3104/admin/payments'
```

Use the seeded admin account to configure a synthetic fee at `/admin/settings`, then select an eligible synthetic reservation and activate its window at `/admin/payments`. Sign into the matching candidate account, confirm checkout, and enter the local token in the test checkout form. After verification, use **Download PDF receipt** from the candidate or admin portal.

## Changed-file inventory

- Go API wiring, payment configuration and local outbox delivery under `backend/cmd/api` and `backend/internal`.
- Financial migrations `000006` and `000007`, payments and outbox SQL, regenerated sqlc models, and payment paths in `backend/api/openapi.yaml`.
- Go PDF/font dependencies and direct test coverage for Cashfree contract fixtures, mock isolation, financial concurrency, and assigned-interviewer auth.
- Candidate payment page, dashboard and portal navigation. Admin payment studio, settings, records and navigation. Shared payment forms, status display and amount formatting.
- PostCSS package and lockfile pin, Playwright fixtures and payment scenario, and the A4 documentation linked above.
- Synthetic receipt and desktop/mobile browser captures under `test-results/sprint-a4`.

## Remaining decisions and Sprint A5 prerequisites

Obtain stakeholder sign-off for production fees, the fee lock-in point, GST treatment, reservation duration and release, treatment of late collection, and refund eligibility, amounts, window and admission consequences. Confirm real Cashfree sandbox behavior, provider-generated auto-refund intake and hosted Supabase controls. Resolve the Next.js production release blocker. Expand fault injection and browser scenario isolation before relying on those cases as release evidence.

**SPRINT A4 COMPLETE WITH EXPLICIT LIMITATIONS**
