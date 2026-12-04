# Security Architecture & Authentication Feasibility — PMRG Solution Platform

**Phase:** 0 — Architecture & Contract Reconciliation  

---

## 1. Critical Vulnerabilities Verified in Existing Codebase

| ID | Severity | Observed File & Line | Vulnerability Description | Phase Remediation |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | **CRITICAL** | `src/lib/auth-context.tsx:228-233, 260-262` | Client-side auth bypass: typing any string containing `"admin"` grants Admin UI access; `loginDemo()` / `loginAdminDemo()` and `localStorage` key `pmrg_user_role_v1` control authorization with zero server verification or password check. | Phase 2 + Phase 7 |
| **SEC-02** | **CRITICAL** | `src/app/(portal)/dashboard/page.tsx:146-153, 442-473` | Client-side privilege escalation: student UI contains `"Simulate Selection"` calling `markInteractionCompleted()` and clickable milestone buttons letting students mark milestones `"completed"`. | Phase 6 + Phase 7 |
| **SEC-03** | **HIGH** | `src/components/internship/PaymentCheckoutModal.tsx:41-55` | Client-authoritative payments: browser simulates payment, invents `PAY_PMRG_*` IDs, and unlocks `paid-awaiting-email` without server checkout or webhook signature verification. | Phase 5 + Phase 7 |
| **SEC-04** | **HIGH** | `src/lib/auth-context.tsx:264-275`, `src/app/(auth)/verify-email/page.tsx:25-29` | Email verification bypass: `registerWithSlot` hardcodes `emailVerified: true`; `/verify-email` accepts any digits (or blank) and redirects after 900ms. | Phase 2 + Phase 7 |
| **SEC-05** | **HIGH** | `src/app/contact/ContactForm.tsx:16, 129-146` | Third-party form submission key hardcoded directly in client bundle (`WEB3FORMS_ACCESS_KEY`) and requests bypass PMRG backend validation/consent storage. | Website Parallel Workstream |
| **SEC-06** | **MEDIUM** | `src/lib/auth-context.tsx:283-284`, `src/app/admin/page.tsx:1016-1021` | Unscanned file handling: resume uploaded directly as Base64 `data:` URL in `localStorage` and rendered inside `<iframe>` without server MIME sniffing or malware scanning. | Phase 3 / Phase 4 |
| **SEC-07** | **MEDIUM** | `src/lib/auth-context.tsx:235-251` | Account data leakage / collision in demo login: signing in as a new email clones `DEMO_PROFILE` (`internId`, installments, college) unless matching the single stored user. | Phase 2 + Phase 7 |
| **SEC-08** | **MEDIUM** | `src/app/privacy-policy/page.tsx:93` | Compliance gap: DPDP Act 2023 notice contains placeholder text (`"Required officer details must be inserted before publication"`) and no working rights/erasure flow. | Website Workstream + Phase 7 |

---

## 2. Supabase Auth Feasibility Analysis

### 2.1 Verified Capabilities & Constraints
1. **JWKS Asymmetric Verification:**
   - Supabase Auth serves `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`.
   - New Supabase projects sign JWTs with **asymmetric `ES256`** (or `RS256`).
   - Go backend uses `MicahParks/keyfunc/v3` + `golang-jwt/jwt/v5` (`v5.3.1`) with:
     - **Strict algorithm allowlist:** `["ES256", "RS256"]` (explicitly reject `HS256` and `none`).
     - **Issuer check:** exact match `iss == "https://<project-ref>.supabase.co/auth/v1"` (or local Supabase Auth URL in local CLI integration tests).
     - **Audience check:** `aud` contains `"authenticated"`.
     - **Expiration & Not-Before:** `exp` required, `nbf`/`iat` enforced with `<= 30s` clock leeway.
2. **Email Verification & Password Recovery:**
   - Supported via Supabase GoTrue OTP / PKCE recovery links (`POST /auth/v1/verify`, `/auth/v1/recover`, or `AdminGenerateLink` + custom transactional email provider so email templates stay consistent).
3. **Session Lifecycle & Revocation Limitations (Verified):**
   - **Limitation:** Supabase access tokens are stateless JWTs (default 1h expiry). Calling `signOut()` or deleting rows from `auth.sessions` invalidates the refresh token immediately, **but an existing access JWT remains cryptographically valid until `exp`**.
   - **Required Mitigation (3-Layer Defense):**
     1. Set Supabase Auth JWT expiry to **300–900 seconds (5–15 minutes)** with silent refresh via `HttpOnly` refresh cookie.
     2. Maintain `pmrg.app_users.tokens_valid_after` updated on logout, password reset, forced revocation, role change, or account suspension; Go middleware rejects any JWT with `iat < tokens_valid_after`.
     3. On high-sensitivity endpoints (payments, refunds, stipends, role updates, payout changes, credential issuance), additionally verify the JWT's `session_id` claim against Supabase Auth (`GET /auth/v1/user`) or active session state.
4. **Mandatory MFA for Privileged Roles (`mentor`, `hr`, `admin`):**
   - Supabase Auth supports TOTP MFA enrollment & challenge, elevating JWT claim `aal` from `"aal1"` to `"aal2"`.
   - Go middleware `RequireMFA_AAL2` enforces `claims.aal == "aal2"` on ALL `/api/v1/admin/*` and `/api/v1/staff/*` routes.
5. **Dual-Email Login Feasibility (Personal + `@pmrgsolution.com`) — CRITICAL FINDING:**
   - **Verified Limitation:** Supabase `auth.users` enforces a single globally unique `email` per user row (`1:1`). Supabase Auth **does NOT natively support arbitrary secondary email aliases** logging into the same `auth.users` identity.
   - **Rejected Anti-Patterns:**
     - Creating two `auth.users` rows (splits UUID, duplicates passwords, breaks MFA continuity).
     - Exposing a public `POST /auth/resolve-email` lookup endpoint (creates an **account enumeration vulnerability**!).
     - Storing duplicate password hashes in `pmrg.app_users`.
   - **Proposed Secure Solution (Backend-Mediated Alias Resolution + BFF Session):**
     - Each person has **exactly one** `auth.users` row (anchored to `pmrg.app_users.auth_subject`) and one password/MFA set in Supabase Auth.
     - `pmrg.user_emails` stores all normalized lowercase emails (`email TEXT UNIQUE`) across both `email_type = 'personal'` and `email_type = 'company'`, preventing collisions globally across both email types.
     - Login goes exclusively through `POST /api/v1/auth/login` on the Go backend:
       1. Rate-limit by IP and normalized email bucket.
       2. Query `pmrg.user_emails` for normalized input email (`is_login_enabled = true AND verified_at IS NOT NULL`).
       3. Resolve the user's canonical `auth.users` login email (`app_users.primary_email`), then proxy the password grant to Supabase Auth (`POST /auth/v1/token?grant_type=password`) **without ever persisting or logging the plaintext password**.
       4. If email is unknown, unverified, disabled, or password fails -> return uniform `401 INVALID_CREDENTIALS` (plus constant-time dummy jitter/delay to mitigate timing-based account enumeration).
   - **Documented Alternative (If Direct Client-Side Supabase SDK Login Were Mandated):**
     - Only allow direct `supabase-js` login with personal email, and after company email assignment either: (a) keep company email strictly for notifications/work identity while login stays personal email, OR (b) switch `auth.users.email` via GoTrue Admin API from personal -> company (losing personal email login). Because the requirement specifies logging in with *either* email on the same account, **Backend-Mediated Alias Resolution via `/api/v1/auth/login` is the recommended design**.

---

## 3. Authentication & Authorization Flow (Diagram 6)

```mermaid
sequenceDiagram
    actor U as User Browser
    participant FE as Next.js Client
    participant Go as Go API (/api/v1)
    participant DB as PostgreSQL (pmrg)
    participant Auth as Supabase Auth

    U->>FE: Enter personal OR company email + password
    FE->>Go: POST /api/v1/auth/login
    Go->>Go: Check rate limit & normalize email
    Go->>DB: Lookup email in pmrg.user_emails (personal or company, verified & login_enabled)
    alt Unknown or Unverified Email
        Go->>Go: Constant-time delay / dummy check
        Go-->>FE: 401 INVALID_CREDENTIALS (generic)
    else Valid Email -> Canonical Primary Email
        Go->>Auth: POST /auth/v1/token?grant_type=password (canonical email + password)
        alt Invalid Password
            Go-->>FE: 401 INVALID_CREDENTIALS (generic)
        else Authenticated
            Auth-->>Go: access_token (JWT), refresh_token
            Go->>Go: Verify JWT signature via JWKS + issue CSRF token
            Go-->>FE: Set HttpOnly Secure SameSite=Lax cookies (pmrg_access, pmrg_refresh) + XSRF cookie
        end
    end

    Note over FE,Go: Subsequent Protected Request (e.g., GET/POST /api/v1/admin/...)
    FE->>Go: Request with cookies + X-CSRF-Token (on mutations)
    Go->>Go: Verify CSRF (mutations) + Verify JWT via JWKS (ES256/RS256, iss, aud, exp)
    Go->>DB: Load app_users + active user_roles WHERE auth_subject = sub
    Go->>Go: Check app_users.status == 'active' AND jwt.iat >= tokens_valid_after
    Go->>Go: Check DB role permission + (if mentor/hr/admin: require jwt.aal == 'aal2') + resource ownership
    Go-->>FE: 200 OK / 403 FORBIDDEN / 403 MFA_REQUIRED
```

---

## 4. Browser Session Handling, CSRF & XSS Controls

- **Token Storage:** Access and refresh tokens NEVER touch `localStorage` or `sessionStorage`. Go sets `HttpOnly; Secure; SameSite=Lax; Path=/api/v1` cookies (or `Path=/` scoped via same-origin reverse proxy `/api/v1/*` on Next.js domain).
- **CSRF Defense:** Double-submit HMAC-bound CSRF token (`pmrg_csrf` readable JS cookie + required `X-CSRF-Token` header on all state-changing routes) **plus** strict `Origin`/`Referer` allowlist validation. Server-to-server webhooks (`/api/v1/webhooks/*`) use gateway HMAC signatures and never accept cookie auth.
- **XSS Defense:** Strict Content Security Policy (`CSP`), React escaping, removal of `data:application/pdf` iframe rendering from `localStorage` (`admin/page.tsx:1016`) in favor of short-lived Supabase Storage signed URLs with `Content-Disposition: attachment` or sandboxed viewer origin.

---

## 5. Additional Security Controls

- **Account Enumeration Prevention:**
  - `/auth/login`: Uniform `401 INVALID_CREDENTIALS`.
  - `/auth/forgot-password`: Always returns `202 Accepted` regardless of account existence.
  - `/auth/register`: Rate-limited (`IP + email`); requires Turnstile/bot protection before Phase 8 production launch; evaluates generic verification response vs interactive conflictUX.
- **Database RBAC & Resource Ownership:** Every student endpoint filters strictly by `student_profiles.user_id = currentUser.ID`; mentor endpoints enforce `enrollments.mentor_user_id = currentUser.ID`. No IDOR via sequential IDs (all public IDs are UUIDv4/v7 or opaque `intern_code`).
- **Financial & Webhook Security:** Raw request body read once with size limit (`256 KiB`), constant-time HMAC comparison (`hmac.Equal`), replay timestamp validation (`<= 5 min`), and `UNIQUE (provider, external_event_id)` in `pmrg.webhook_events`.
- **DPDP Act 2023 Compliance:** Named Grievance Officer on `/privacy-policy`, explicit versioned consent ledger (`pmrg.consent_records`), parental consent gate if minors allowed (`BIZ-01`), and auditable data access/correction/erasure workflow (`pmrg.privacy_requests`).
