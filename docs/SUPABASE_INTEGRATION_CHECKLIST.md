# Supabase Integration & Activation Checklist — PMRG Solution Platform

**Status:** Pending Hosted / Local Supabase Dev Project Provisioning  
**Target Environment:** Staging / Production / Dedicated Throwaway Supabase Dev Project  
**Security Policy:** Never commit real keys or run unapproved migrations against production.

---

## 1. Supabase Project & Key Retrieval

1. Create an isolated Supabase project (separate dev/staging/prod projects).
2. Retrieve from **Project Settings -> API**:
   - `SUPABASE_URL`: `https://<project-ref>.supabase.co`
   - `SUPABASE_ANON_KEY`: Publishable/anon key (used for GoTrue public auth proxy calls)
   - `SUPABASE_SERVICE_ROLE_KEY`: **Backend-only secret** (`cmd/api` and `cmd/worker` only; NEVER expose to Next.js client, logs, or API responses).

---

## 2. Authentication Signing Keys, Issuer, Audience & JWKS

1. Ensure Supabase Auth uses **asymmetric JWT signing (`ES256` or `RS256`)** — `HS256` and `none` are rejected by `JWTVerifier`.
2. Configure short JWT expiry (**300–900 seconds**, e.g. `900s` / `15m`) under **Authentication -> Settings**.
3. Set backend environment variables:
   - `AUTH_PROVIDER=supabase` (`local_test` is rejected in `staging`/`production`)
   - `AUTH_ISSUER=https://<project-ref>.supabase.co/auth/v1`
   - `AUTH_AUDIENCE=authenticated`
   - `AUTH_JWKS_URL=https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json` (must match `SUPABASE_URL` host).

---

## 3. Email Confirmation, Redirect Allowlists & MFA

1. Enable **Confirm email** under **Authentication -> Providers -> Email**.
2. Configure **Site URL** and **Redirect URLs** allowlist to exact frontend origin(s) (`https://pmrgsolution.com/verify-email`, `https://pmrgsolution.com/reset-password`).
3. Enable **TOTP Multi-Factor Authentication** under **Authentication -> Multi-Factor** (required for `admin`, `hr`, `mentor` `aal2` enforcement).

---

## 4. Database Role Provisioning, PostgREST Lockdown & TLS

1. Connect to Supabase PostgreSQL over **TLS (`sslmode=require`)**.
2. Bootstrap `pmrg_migrator` (schema owner, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOBYPASSRLS`) and `pmrg_app` (restricted runtime role, `NOBYPASSRLS`).
3. Run versioned migrations (`000001`..`000003`+) exclusively under `pmrg_migrator`.
4. Verify in **Project Settings -> API -> Exposed schemas** that **`pmrg` is NOT exposed** to PostgREST.
5. Verify `pmrg_app` runtime `DATABASE_URL` uses `sslmode=require` and `pmrg_app` credentials (never `postgres` or `pmrg_migrator`).

---

## 5. Session Cookies, CORS & CSRF

1. Set `COOKIE_SECURE=true` (mandatory in `staging`/`production`).
2. Set `CORS_ALLOWED_ORIGINS` to the exact frontend origin(s) (no `*` wildcard).
3. Set `CSRF_SECRET` to a cryptographically random >= 32-character secret.
4. Ensure Next.js proxies `/api/v1/*` on the same origin (or shares the parent domain) so `SameSite=Lax; HttpOnly; Secure` cookies work cleanly.

---

## 6. Synthetic Integration Accounts & Live Acceptance Tests

Before declaring production readiness, execute the **Hosted Supabase Verification Backlog** against a dedicated throwaway dev project:
1. Live `ES256`/`RS256` JWKS fetch & key rotation test.
2. Live GoTrue `POST /auth/v1/token?grant_type=password`, `refresh_token`, `logout`, `verify`, `recover`, and `admin/users` roundtrip.
3. Live **ARCH-02** dual-email login test (personal email + `@pmrgsolution.com` alias resolving to canonical `auth.users` identity).
4. Live **ARCH-03** compensating `DeleteUser` test when DB commit fails after `admin/users` creation.
5. Live TOTP MFA enrollment, challenge, and `aal1` -> `aal2` token upgrade test.
6. PostgREST Data API isolation test (`anon` and `authenticated` JWTs receive `404`/`401`/0 rows on `pmrg.*`).

---

## 7. Future Private Storage Configuration (Phase 3+)

- Create private Supabase Storage buckets (`resumes`, `appeal-evidence`, `credentials`) with public access disabled and zero direct `anon`/`authenticated` bucket policies.

---

## 8. Environment Variable Reference

See [backend/.env.supabase.example](../backend/.env.supabase.example) for the complete safe template.


## Sprint A4 continuation

Hosted Auth, private Storage, malware scanning and hosted migration/grant verification remain pending. The local payment provider rejects hosted Supabase identity or storage configuration. The payment implementation grants access through Go and the restricted runtime role in pmrg. Review hosted RLS and default privileges and confirm the payment webhook ingress independently before enabling hosted payments. See the [Cashfree checklist](CASHFREE_INTEGRATION_CHECKLIST.md).
