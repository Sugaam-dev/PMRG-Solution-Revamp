# Cashfree Payment Gateway integration checklist

Official documentation accessed 5 December 2026. The HTTP adapter pins API version `2026-01-01`. Sandbox and production use separate credentials and provider identities. Adapter fixtures use a loopback HTTP server.

| Contract | Verification |
| --- | --- |
| Environment and authentication | Sandbox `https://sandbox.cashfree.com/pg`, production `https://api.cashfree.com/pg`. Send `x-api-version`, `x-client-id` and `x-client-secret` on the Go server. [Overview](https://www.cashfree.com/docs/api-reference/payments/latest/overview) |
| Create and retrieve order | `POST /orders` and `GET /orders/{order_id}`. Set merchant order ID, INR amount with at most two decimals, customer ID and phone, expiry, notification URL and return URL. Preserve the same UUID in `x-request-id` and `x-idempotency-key` for create recovery. Validate provider order ID, currency, amount, expiry and state. Published minimum INR 1. The Create Order contract specifies no universal maximum. Confirm merchant and payment-method limits before setting the local ceiling. [Create Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/create-order), [Get Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/get-order) |
| Order expiry and replacement | `ACTIVE` means an order can still accept attempts. The provider documents that an `EXPIRED` order cannot initiate another transaction. `TERMINATION_REQUESTED` remains unresolved. The backend waits for a verified terminal state and checks attempts before allowing replacement. [Get Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/get-order), [Webhook idempotency](https://www.cashfree.com/docs/payments/online/webhooks/webhook-idempotency) |
| Payment attempt | `GET /orders/{order_id}/payments` retrieves distinct `cf_payment_id` values and `SUCCESS`, `PENDING`, `FAILED`, `NOT_ATTEMPTED`, `USER_DROPPED`, `CANCELLED` or `VOID`. Use provider completion time for deadline decisions and preserve verified financial evidence independently of admission. [Get Payments for an Order](https://www.cashfree.com/docs/api-reference/payments/latest/payments/get-payments-for-an-order) |
| Checkout | Cashfree JS v3 hosted redirect receives `paymentSessionId` and `redirectTarget: "_self"`. Whitelist the merchant portal domain in Cashfree. The configured return points to `/payments`. Use any return order ID only to trigger an owned server-side reconciliation. [Hosted Web Checkout](https://www.cashfree.com/docs/payments/online/web/redirect) |
| Payment and refund webhooks | Verify Base64 HMAC-SHA256 over the exact millisecond timestamp header concatenated with the raw request body. Require both headers, constant-time comparison and a bounded body. The application rejects timestamps more than five minutes old or one minute ahead as a local replay policy. Confirm delayed-delivery and timestamp re-signing behavior in sandbox. Verify final data through authenticated GET APIs and use durable content fingerprints plus unique provider IDs. [Signature verification](https://www.cashfree.com/docs/payments/online/webhooks/signature-verification), [Payment events](https://www.cashfree.com/docs/api-reference/payments/latest/payments/webhooks), [Refund events](https://www.cashfree.com/docs/api-reference/payments/latest/refunds/webhooks) |
| Refunds | `POST /orders/{order_id}/refunds` with stable merchant refund ID and exact amount. `GET /orders/{order_id}/refunds/{refund_id}` verifies identity, amount, currency and outcome. Merchant refunds are gated by a synthetic local policy in A4. Provider auto-refund events are a separate payload family requiring follow-up before production. [Create Refund](https://www.cashfree.com/docs/api-reference/payments/latest/refunds/create-refund), [Get Refund](https://www.cashfree.com/docs/api-reference/payments/latest/refunds/get-refund), [Refund events](https://www.cashfree.com/docs/api-reference/payments/latest/refunds/webhooks) |

## Configuration

| Environment variable | Purpose |
| --- | --- |
| `PAYMENT_PROVIDER` | Defaults to `disabled`. Explicit alternatives are `local_mock`, `cashfree_sandbox` and `cashfree_production`. A failed external provider request leaves the configured provider in place. |
| `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET` | Server-only merchant secrets. Keep values in deployment secret storage. |
| `CASHFREE_RETURN_URL`, `CASHFREE_WEBHOOK_URL` | Configured HTTPS endpoints ending with `/payments` and `/api/v1/webhooks/payments/cashfree`. Use verified merchant DNS and provision the webhook in the Cashfree merchant dashboard. |
| `CASHFREE_MAX_ORDER_PAISE` | Required for Cashfree. Account-verified INR ceiling as integer paise. |
| `PAYMENT_HTTP_TIMEOUT` | Provider request timeout. Defaults to 5 seconds, capped at 8 seconds. |
| `PAYMENT_RECEIPT_ISSUER` | Receipt issuer display name. Confirm the production legal display name and font coverage before release. |
| `PAYMENT_MOCK_CONTROL` | Synthetic-only control token of at least 32 characters. Pass through the local test harness. |
| `PAYMENT_SYNTHETIC_REFUNDS` | Disabled by default. Enables the explicitly synthetic full-refund policy only with the local mock. |

## Release gates

- [x] Verify official REST and JS contracts against the adapter and mock HTTP fixture.
- [ ] Confirm merchant/KYC, supported payment-method limits, allowed domains, HTTPS ingress, webhook delivery and signature retry behavior in an authorized sandbox.
- [ ] Verify completed timestamps, expired and terminated orders, provider-generated auto-refunds and refund status discrepancy handling with sandbox evidence.
- [ ] Approve production fees, ownership of activation, payment window duration, fee lock-in point, late payments, reservation release, refund rules and receipt identity. Assess GST and any separate invoice requirement.
- [ ] Remediate the unsupported Next.js release and other open release risks. Confirm hosted Supabase identity, storage and malware scanning separately.
- [ ] Enable `cashfree_production` only with explicit deployment authorization, production credentials and verified alerting. Verify backend-only secrets, ingress rate limits and actionable monitoring for provider exceptions.
