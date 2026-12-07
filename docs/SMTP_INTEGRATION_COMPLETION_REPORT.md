# SMTP integration completion report

## Acceptance

| Check | Status | Evidence |
|---|---|---|
| Go SMTP implementation | Implemented | External SMTP can run in `local`, `staging` and `production`. An opt-in Mailpit mode is available for local development and automated tests. |
| Automated verification | Passed | Backend unit tests, disposable PostgreSQL and Mailpit integration tests, `go vet`, `go build` and sqlc regeneration. |
| Real external email delivery | Pending | An approved inbox and valid provider credentials are needed for live evidence. |

## Root cause and implementation

The Sprint A4 worker exited unless it saw a local/test environment, the synthetic auth provider, a recognized local database, and a loopback or Mailpit host. The sender issued SMTP envelope and data commands without upgrading the connection or authenticating. Configuration exposed only host, port and sender.

The Go API still starts the existing worker. The worker claims a single email event under the outbox lease, sends over verified STARTTLS or implicit TLS with PLAIN, LOGIN or XOAUTH2, and checks the claimed attempt when recording the result. Temporary SMTP responses and network failures retry with exponential backoff. Permanent SMTP responses and invalid recipients dead-letter. Status values contain the delivery stage and a numeric SMTP code or a fixed reason. SMTP acceptance means the server took responsibility for the message. An approved inbox check establishes end-to-end delivery.

Before this change, the development auth provider accepted a fixed fixture token and had no registration email. With SMTP enabled, local registration now creates an expiring challenge and outbox event in the same database transaction as the account. The outbox worker and verification endpoint derive the same code from the event ID and a backend secret. Codes stay out of the outbox payload and in-app notifications. Verification consumes the challenge under a database lock. Expiry is ten minutes, the wrong-code limit is five, and resend is subject to a 60-second account cooldown as well as the existing per-IP rate limit. The fixed fixture token remains available only in SMTP-disabled synthetic auth mode.

Supabase remains the owner of its signup verification, resend and recovery. Go SMTP settings configure the Go application outbox. The current Supabase adapter creates accounts through its admin user endpoint, so initial hosted confirmation delivery remains a separate integration gap. See the [Supabase Auth email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [Supabase custom SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp).

## Security review

| Boundary | Finding and evidence |
|---|---|
| Transport and authentication | External connections require TLS 1.2 or newer with hostname and certificate verification. Fixture tests reject a missing STARTTLS capability, an untrusted certificate, and a mismatched hostname. The plaintext path checks the actual destination IP for loopback or a private Docker Mailpit address. |
| Credentials and message content | Startup log tests confirm credential and OTP-secret redaction. SMTP reply text stays out of status data and logs. Sender and recipient validation and subject normalization protect the message headers. An optional exact recipient allowlist blocks delivery before a connection is opened. |
| Account verification | Integration tests cover replay, concurrent verification, expiry, five wrong attempts, blocked resend during cooldown, and replacement after expiry. Registration codes are email-only. The secured flow runs only with the local test auth provider. |
| Delivery duplication | Row locks, timed leases, attempt checks and stable Message-IDs reduce duplicate attempts. If the provider accepts SMTP DATA and the worker loses the connection or fails to record acceptance, a retry can still produce a duplicate. |

## Verification commands

Run from `backend`.

| Command | Result |
|---|---|
| `go test -count=1 ./...` | Passed. Includes SMTP configuration, authenticated TLS, credential rejection, timeouts, SMTP reply classification and log redaction. |
| `go test -tags=integration -count=1 ./tests/integration/...` | Passed with local Docker containers. Registration email reached Mailpit after an injected timeout and the extracted code worked through the existing API. The focused Mailpit test runs in the host integration suite with Docker access. |
| `go vet ./...` | Passed. |
| `go build ./...` | Passed. |
| `sqlc generate` | Passed and reproduced the changed generated files byte for byte. |

The synthetic SMTP fixtures and Mailpit used reserved test domains. Browser execution and approved-inbox delivery remain pending. OAuth expiry management remains with the operator or deployment secret provider. The local test authentication provider keeps credentials in memory, so an API restart during a local registration smoke test requires a fresh test account.

## Files and developer setup

| Change | Files |
|---|---|
| Created | `backend/internal/modules/notifications/smtp.go`, `backend/internal/modules/notifications/smtp_test.go`, `backend/internal/platform/config/smtp.go`, `backend/internal/platform/config/smtp_test.go`, `backend/internal/modules/identity/registration_email.go`, `backend/db/queries/registration_verification.sql`, `backend/migrations/000008_registration_verification.up.sql`, `backend/migrations/000008_registration_verification.down.sql`, `backend/tests/integration/smtp_test.go`, and this report. |
| Modified | `backend/.env.example`, `backend/README.md`, `backend/cmd/api/main.go`, `backend/db/queries/outbox.sql`, `backend/internal/modules/identity/auth/local_test_provider.go`, `backend/internal/modules/identity/handlers.go`, `backend/internal/modules/identity/register.go`, `backend/internal/modules/identity/service.go`, `backend/internal/modules/notifications/worker.go`, `backend/internal/platform/config/config.go`, `docs/SPRINT_A4_COMPLETION_REPORT.md`. |
| Generated | `backend/internal/platform/database/db/registration_verification.sql.go` (new), `backend/internal/platform/database/db/models.go`, `backend/internal/platform/database/db/outbox.sql.go`. |

Use the [SMTP configuration and approved registration smoke test](../backend/README.md#transactional-email-and-registration-verification) for environment variables, Outlook and Microsoft 365 settings, startup, and the existing frontend verification screen.
