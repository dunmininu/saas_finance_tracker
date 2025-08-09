## Frontend Security Checklist (Jeton-inspired SaaS)

Scope: Next.js App Router frontend in `web/` for the SaaS finance tracker. Target bar: enterprise-grade (Google/Amazon/Facebook-level) user security and privacy.

### 1) Authentication & Session
- [ ] Prefer httpOnly, Secure, SameSite cookies for access/refresh tokens (short-lived access; rotated refresh)
- [ ] CSRF token on mutating requests when using cookies (double-submit or same-site strict)
- [ ] Brute-force protection UX (progressive delays, captcha gate if needed)
- [ ] No account enumeration in messages
- [ ] Rotate session on privilege change; global logout with session/device list
- [ ] Optional MFA: TOTP + WebAuthn (passkeys)

### 2) Authorization & Multi-tenancy
- [ ] UI gates for RBAC; server enforces authorization as source of truth
- [ ] Tenant isolation: never trust client-sent tenant IDs; server injects by claim
- [ ] Avoid leaking internal IDs; use UUIDs; validate ownership server-side

### 3) Security Headers
- [ ] Strict CSP (tuned per env) with minimal allowances
- [ ] Clickjacking: `frame-ancestors 'none'`
- [ ] MIME sniffing: `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Permissions-Policy` deny sensitive features by default
- [ ] HSTS in production (preload, includeSubDomains)

### 4) Data Handling & UI Hardening
- [ ] Zod validation for inputs; sanitize any HTML; avoid `dangerouslySetInnerHTML`
- [ ] Generic error messages; no stack traces/PII in UI
- [ ] `Cache-Control: no-store` for auth/profile pages
- [ ] Avoid caching protected responses in SW/CDN

### 5) Third‑party & Supply Chain
- [ ] Minimize third-party scripts; SRI where applicable
- [ ] LTS-only deps; automated updates (Renovate); SCA in CI
- [ ] Disallow `eval`/`new Function`; sanitize SVGs/assets

### 6) Build, CI/CD, Secrets
- [ ] Reproducible builds; lockfile-only installs in CI
- [ ] Type-check + ESLint security rules in CI; SCA gate
- [ ] Never ship secrets; only `NEXT_PUBLIC_*` non-sensitive config
- [ ] Source maps: strip/guard in prod

### 7) Network & Transport
- [ ] HTTPS only; redirect HTTP→HTTPS; HSTS
- [ ] Tight CORS; exact origin allowlist; credentials only if needed
- [ ] Dev proxy with strict origin; prod base URL via env

### 8) Observability & Privacy
- [ ] Sentry (browser) with PII scrubbing + sampling
- [ ] No PII in logs; consent for analytics
- [ ] CSP `report-to` endpoint (optional)

### 9) PWA/Service Worker (if used)
- [ ] Narrow SW scope; versioned caches; avoid caching auth endpoints
- [ ] Validate cached responses; avoid cache poisoning

### 10) Performance-Security Synergy
- [ ] Code splitting; lazy-load admin/reporting
- [ ] Next image allowlist to prevent SSRF-like issues
- [ ] Prefer reduced-motion; gate heavy WebGL/3D

### 11) Testing & Threat Modeling
- [ ] Threat model (STRIDE) for auth, tenant switching, exports
- [ ] E2E (Playwright): auth flow, role-gated routes, CSRF checks
- [ ] A11y scans (axe) in CI
- [ ] Snapshot critical headers in integration tests

---

## Immediate Backlog (Execution Order)
1. [x] Add strict security headers via `web/next.config.ts` (CSP, HSTS, referrer, permissions)
2. [x] SSR guard scaffold for protected routes (middleware); redirects to `/login`
3. [x] Set `Cache-Control: no-store` on auth pages (login/register) and `/profile`
4. [x] Configure Next images allowlist via `NEXT_PUBLIC_IMAGE_DOMAINS`
5. [ ] Switch frontend auth to httpOnly cookies (backend change; rotate refresh token on use)
6. [x] Add Zod validation for forms and client decoders for API responses
7. [~] Add Playwright auth flow, header snapshots, and axe checks in CI (basic tests added; axe pending)
8. [ ] Enable Renovate; SCA gates in CI

Notes:
- Dev CSP will allow `unsafe-eval` for tooling; prod CSP will be stricter.
- SSR guard will initially check a cookie placeholder; becomes robust once httpOnly cookies are implemented.


### Backend httpOnly cookie migration plan

Backend changes
- [ ] Login: issue `access` (short-lived, e.g., 10–15m) and `refresh` (7–30d) as httpOnly, Secure, SameSite=Lax cookies. Do not return tokens in JSON body.
- [ ] Refresh endpoint: rotate refresh token on each use; reuse detection → revoke session; set new cookies.
- [ ] Logout: clear cookies; revoke server-side session; provide revoke-all endpoint.
- [ ] Profile endpoint: rely on access cookie; no Authorization header required.

Frontend changes
- [ ] Remove temporary client `accessToken` cookie logic in `/login` and `/register`.
- [ ] Update `api.ts` to omit Authorization header; rely on cookies with `credentials: 'include'`.
- [ ] On 401, call `/api/v1/auth/refresh` (cookies) and retry.
- [ ] Middleware guard: check presence of an auth cookie (e.g., access) or probe `/api/v1/auth/profile` using a lightweight HEAD/GET during SSR when needed.

Security notes
- [ ] Add CSRF token on mutating requests (double-submit token in non-cookie header, verified server-side) since cookies are used.
- [ ] Ensure HSTS enabled in prod; cookies flagged `Secure`.

---

## Progress Log
- Implemented environment-aware CSP: dev allows `'unsafe-eval'`/HMR; prod remains strict.
- Added SSR auth guard middleware; temporary client cookie only when cookie mode is off.
- No-store caching applied to `/login`, `/register`, `/profile`.
- Image allowlist via `NEXT_PUBLIC_IMAGE_DOMAINS`.
- Zod-based response parsing in client; Zod form validation on auth pages.
- Playwright e2e added (redirect + headers). Tests run against a production build on port 3002 for stability.
- Backend groundwork for cookie-auth and CSRF header checks is in place; final switch pending env toggle and refresh rotation.


