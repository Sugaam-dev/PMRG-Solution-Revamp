# Low-Level Design (LLD) — PMRG Solution Backend (Go)

**Phase:** 0 — Architecture & Contract Reconciliation  

---

## 1. Go Repository Layout

```text
backend/
├── cmd/
│   ├── api/main.go                 # HTTP server entrypoint (Chi router + graceful shutdown)
│   └── worker/main.go              # Background outbox, ClamAV scan, and cleanup worker
├── api/
│   └── openapi.yaml                # Contract-first OpenAPI 3.1 specification
├── migrations/
│   ├── 000001_init_roles_and_schema.up.sql
│   ├── 000001_init_roles_and_schema.down.sql
│   └── ...                         # Versioned golang-migrate SQL files
├── sqlc.yaml                       # sqlc configuration targeting pgx/v5
├── internal/
│   ├── platform/
│   │   ├── config/                 # Env parsing & validation (fail-fast on missing secrets)
│   │   ├── db/
│   │   │   ├── pool.go             # pgxpool setup, Tx helper, advisory lock helper
│   │   │   ├── queries/            # Raw .sql queries for sqlc
│   │   │   └── sqlcgen/            # Generated code (never hand-edited)
│   │   ├── httpserver/             # Chi router setup, JSON envelope, error mapping
│   │   ├── middleware/             # RequestID, Recover, SecurityHeaders, CORS, CSRF, AuthJWT, RBAC, MFA, Idempotency, RateLimit
│   │   ├── outbox/                 # Outbox enqueuer + FOR UPDATE SKIP LOCKED dispatcher
│   │   ├── audit/                  # Append-only audit writer (executes inside domain tx)
│   │   └── providers/              # Interfaces + mock & adapter implementations
│   │       ├── payment/            # PaymentGateway interface + mock + future gateways
│   │       ├── email/              # EmailProvider interface + SMTP/Mailpit + API providers
│   │       ├── meeting/            # MeetingProvider interface + mock + future Google/Zoom
│   │       ├── storage/            # Private Storage HTTP client (Supabase Storage REST)
│   │       └── scanner/            # MalwareScanner interface + ClamAV TCP INSTREAM + test stub
│   └── modules/
│       ├── identity/
│       ├── programme/
│       ├── scheduling/
│       ├── onboarding/
│       ├── finance/
│       ├── internship/
│       ├── documents/
│       └── notifications/
└── tests/
    └── integration/                # Testcontainers PostgreSQL + contract tests
```

---

## 2. Core Provider Interfaces

Keeping external integrations behind Go interfaces guarantees zero vendor lock-in and deterministic local/CI testing:

```go
package payment

type OrderRequest struct {
    AttemptID      uuid.UUID
    EnrollmentID   uuid.UUID
    AmountPaise    int64
    Currency       string // Must be "INR"
    ReceiptRef     string
    CustomerEmail  string
    CustomerPhone  string
}

type OrderResponse struct {
    ProviderOrderID string
    CheckoutToken   string
    ExpiresAt       time.Time
}

type WebhookEvent struct {
    ExternalEventID   string
    EventType         string // "payment.captured" | "payment.failed" | "refund.processed"
    ProviderOrderID   string
    ProviderPaymentID string
    ProviderRefundID  string
    AmountPaise       int64
    Currency          string
    MethodType        string
    RawPayload        []byte
}

type Gateway interface {
    Name() string
    CreateOrder(ctx context.Context, req OrderRequest) (OrderResponse, error)
    VerifyWebhook(ctx context.Context, headers http.Header, body []byte) (WebhookEvent, error)
    CreateRefund(ctx context.Context, providerPaymentID string, amountPaise int64, idempotencyKey string) (string, error)
}
```

- **Local Deterministic Mock Gateway (`mock`):** Implements `Gateway` with deterministic test behaviors controlled by explicit test keys/amounts (e.g., standard capture, simulated failure, simulated duplicate webhook, simulated late capture) and HMAC-SHA256 webhook signatures using a local dev secret.
- **`EmailProvider`:** `Send(ctx, EmailMessage) (providerMsgID string, err error)` — local uses `net/smtp` against **Mailpit** (`localhost:1025`); production plugs in SES / Postmark / Resend.
- **`MeetingProvider`:** `CreateMeeting(ctx, MeetingRequest) (MeetingResult, error)` & `CancelMeeting(ctx, externalID)` — supports `manual` (Admin pastes Meet/Zoom/Teams URL validated against HTTPS allowlist) or `mock` locally, and future Google Calendar / Zoom adapters.
- **`StorageClient`:** Uses `net/http` with `SUPABASE_SERVICE_ROLE_KEY` against Supabase Storage REST endpoints (`/storage/v1/object/upload/sign/...`, `/storage/v1/object/sign/...`, object delete, object download for ClamAV scan) and a local filesystem/MinIO-compatible stub for plain unit/non-Supabase tests.
- **`MalwareScanner`:** `Scan(ctx, r io.Reader) (ScanVerdict, error)` — connects to ClamAV `clamd` via TCP (`INSTREAM` command) or returns deterministic EICAR-aware verdicts in unit tests.

---

## 3. Financial Precision & Rounding Rules

1. **Monetary Types:** Every monetary figure in PostgreSQL (`BIGINT`) and Go (`int64`) is stored in **integer paise** (`₹1.00 = 100 paise`). Float types (`float32`, `float64`) are **strictly prohibited** in monetary storage or arithmetic.
2. **Percentage Calculations (Basis Points):**
   - Tax rates and attendance rates use integer **basis points (`bps`)**: `100% = 10000 bps`, `18% GST = 1800 bps`, `85.00% attendance = 8500 bps`.
   - Formula for percentage discount (`discount_bps`) using integer arithmetic with deterministic half-up rounding:
     ```go
     discountPaise := (basePaise*int64(discountBps) + 5000) / 10000
     ```
   - Tax extraction (if tax-inclusive) vs tax addition (if tax-exclusive) is executed strictly from the `cohorts` configuration and frozen in `pmrg.pricing_snapshots` before payment initiation.
3. **Invoice Numbering (Concurrency-Safe):**
   - Format: `PMRG/FY26-27/000001` (Indian fiscal year April–March).
   - Inside the payment capture transaction:
     ```sql
     INSERT INTO pmrg.invoice_sequences (fiscal_year, last_seq, updated_at)
     VALUES ($1, 1, now())
     ON CONFLICT (fiscal_year)
     DO UPDATE SET last_seq = pmrg.invoice_sequences.last_seq + 1, updated_at = now()
     RETURNING last_seq;
     ```
   - Atomic `INSERT ... ON CONFLICT DO UPDATE` guarantees strict monotonicity without gaps from concurrent readers and without advisory-lock complexity.

---

## 4. Concurrency Control & Idempotency Mechanics

### 4.1 Atomic Interview Slot Claiming
- `booking` and `rescheduling` execute in `READ COMMITTED` transactions using row-level `FOR UPDATE`:
  ```sql
  UPDATE pmrg.interview_slots
  SET booked_count = booked_count + 1
  WHERE id = $1
    AND status = 'open'
    AND booked_count < capacity
  RETURNING id, starts_at, ends_at, duration_minutes;
  ```
- When rescheduling (`old_slot_id -> new_slot_id`), rows are locked in deterministic UUID order (`ORDER BY id`) before updating counts to guarantee zero deadlocks.

### 4.2 Durable HTTP Idempotency Middleware
Required on all mutating non-idempotent POST endpoints (`register`, `slots/book`, `slots/reschedule`, `payments/checkout`, `refunds`, `stipends/approve`, `stipends/mark-paid`):
1. Client sends `Idempotency-Key` header (UUIDv4/v7 or 16–128 char token).
2. Server hashes `(method + path + canonical JSON body)` -> `request_sha256`.
3. Inside the request's database transaction:
   - `INSERT INTO pmrg.idempotency_records (...) ON CONFLICT (scope, actor_user_id, idempotency_key) DO NOTHING`.
   - If inserted: proceed with business transaction, store `response_status`, `response_body`, `state = 'completed'` before `COMMIT`.
   - If conflict: `SELECT ... FROM pmrg.idempotency_records FOR UPDATE`:
     - If `request_sha256` differs -> return `422 IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`.
     - If `state == 'in_progress'` -> return `409 REQUEST_IN_PROGRESS`.
     - If `state == 'completed'` -> replay stored `response_status` and `response_body` immediately without re-executing business logic!

---

## 5. Transactional Outbox Pattern (Diagram 14)

Every domain transaction requiring asynchronous work (emails, notification delivery, ClamAV file scan, meeting link sync, credential PDF generation) inserts into `pmrg.outbox_events` in the **same database transaction** as the domain mutation.

```mermaid
sequenceDiagram
    participant Service as Domain Service
    participant DB as PostgreSQL (pmrg)
    participant Poller as Worker Poller
    participant Handler as Event Handler
    participant Ext as Email / ClamAV / Provider

    Service->>DB: BEGIN TX
    Service->>DB: Mutate Domain Table (e.g., installments = paid)
    Service->>DB: INSERT INTO pmrg.outbox_events (status='pending', payload)
    Service->>DB: COMMIT TX

    loop Every 1s or LISTEN/NOTIFY wakeup
        Poller->>DB: BEGIN TX
        Poller->>DB: SELECT ... FROM pmrg.outbox_events WHERE status='pending' AND next_attempt_at <= now() ORDER BY created_at LIMIT 25 FOR UPDATE SKIP LOCKED
        Poller->>DB: UPDATE status='processing', locked_by=workerID, locked_at=now()
        Poller->>DB: COMMIT TX

        Poller->>Handler: Dispatch event by event_type
        Handler->>Ext: Execute external I/O (idempotent provider key = outbox_event.id)
        alt Success
            Handler->>DB: UPDATE outbox_events SET status='completed', processed_at=now()
        else Transient Failure (attempts < max_attempts)
            Handler->>DB: UPDATE outbox_events SET status='pending', attempts=attempts+1, next_attempt_at=now()+backoff, last_error=...
        else Exhausted (attempts >= max_attempts)
            Handler->>DB: UPDATE outbox_events SET status='dead_letter', last_error=...
        end
    end
```

- **Stale Lock Recovery:** A sweeper resets `processing` rows whose `locked_at < now() - interval '5 minutes'` back to `pending` so crashed workers never strand events.
- **Downstream Idempotency:** Handlers pass `outbox_event.id` as provider idempotency/dedup reference and check target state (e.g., `notification_deliveries` or `stored_files.scan_status`) before mutating.

---

## 6. Standardized HTTP API Envelope & Middleware Order

### Middleware Stack (Chi)
1. `RealIP` (trusted proxy CIDRs only)
2. `RequestID` (`X-Request-ID`)
3. `StructuredLogger` (`slog` — masks Authorization headers, cookies, emails/phones where PII policy applies)
4. `Recoverer` (returns RFC-style JSON `500`, never leaks stack traces)
5. `SecurityHeaders` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`)
6. `CORS` (strict explicit frontend origin allowlist, `AllowCredentials: true`)
7. `MaxBodyBytes` (default `1 MiB` JSON limit; multipart unused since files upload directly via signed URLs)
8. `CSRFVerify` (enforced on cookie-authenticated `POST/PUT/PATCH/DELETE`, skipped for `/api/v1/webhooks/*` and `GET/HEAD/OPTIONS`)
9. `AuthJWT` (JWKS validation -> extracts `sub`, `session_id`, `aal`, `iat`)
10. `LoadDBUserContext` (verifies `app_users.status = 'active'`, `iat >= tokens_valid_after`, loads `user_roles`)
11. `RequireRole` / `RequireMFA_AAL2` (route-group guards)

### Error Response Contract
```json
{
  "error": {
    "code": "SLOT_CAPACITY_EXHAUSTED",
    "message": "The selected interview slot is no longer available.",
    "request_id": "req_01J...",
    "details": [
      { "field": "slot_id", "reason": "booked_count reached capacity" }
    ]
  }
}
```
