## Project Scope & Roadmap

Reference style: Jeton’s minimalist, card-first aesthetic with bold typography and subtle motion [Jeton](https://www.jeton.com/).

### UI (Next.js web/)
- **Design system**
  - [ ] Tokens (brand, surfaces, borders), spacing, typography
  - [ ] Card patterns, light/dark mode, gradients per brand
- **Core components**
  - [x] AppShell
  - [ ] TopNav, SideNav, TenantSwitcher
  - [ ] DataTable (virtualized), Pagination, FilterChips
  - [ ] Forms (React Hook Form + Zod), MoneyInput, DateRangePicker
  - [x] Charts (trend/area, donut)
  - [ ] Charts (bar)
  - [ ] Feedback (Toasts, Skeletons, Empty, ErrorBoundary)
- **Accessibility & performance**
  - [ ] Keyboard nav, focus rings, color contrast, reduced motion
  - [ ] Code-splitting
  - [x] Image allowlist (Next images.remotePatterns)
  - [ ] Table virtualization
- **Auth**
  - [x] Pages: /login, /register
  - [ ] Pages: /forgot, /reset
  - [x] SSR/middleware guard to protect app routes
  - [ ] Session refresh UX; logout everywhere
- **Dashboard**
  - [x] KPIs wired to /api/v1/reports/summary
  - [x] Trend chart (6–12 months), budget utilization donut
  - [ ] Recent transactions list
- **Transactions**
  - [x] Server-driven filters (date/type/account/category)
  - [ ] CRUD drawer with optimistic updates
  - [ ] CSV import stub with validation
- **Budgets**
  - [ ] Grid with utilization; status tags
  - [ ] Detail view: category breakdown and variance
- **Reports**
  - [ ] Summary, Cash Flow, Budget Performance, Comparative
  - [ ] CSV export
- **Settings**
  - [ ] Profile & Security (password change, MFA placeholder)
  - [ ] Tenant switcher UI
  - [ ] API keys (read-only placeholder)
- **3D/Motion (optional)**
  - [ ] Subtle react-three-fiber hero background (fallback on reduced-motion)
  - [ ] Framer Motion micro-interactions

### Frontend security & reliability
- [x] Security headers: CSP, Referrer-Policy, Permissions-Policy, X-Content-Type-Options, HSTS (prod)
- [x] Auth via httpOnly, Secure, SameSite cookies; CSRF token on mutating requests
- [ ] Zod decoders for all API responses (in progress; major endpoints covered)
- [x] Cache-Control: no-store on auth/profile pages
- [ ] Observability: Sentry (PII scrubbing), minimal RUM with consent
- [ ] Tests: RTL unit, Playwright auth/role gates, axe checks in CI (in progress: Playwright auth flow stub)
- [ ] Supply chain: Renovate, SCA gate, LTS-only deps

### Backend (Express API)
- **Auth**
  - [x] Cookie-mode tokens: short-lived access + refresh cookie (rotation/reuse detection TBD)
  - [ ] Session/device list endpoints; revoke-all
  - [ ] MFA scaffolds (TOTP/WebAuthn)
- **Multi-tenancy**
  - [ ] Derive tenantId from JWT; forbid client-sent tenant IDs
  - [ ] Per-request tenant context; ensure queries are scoped
  - [ ] Optional RLS design notes
- **API surface**
  - [ ] Transactions: list, filters, CRUD; CSV import endpoint
  - [ ] Budgets: CRUD, categories, performance aggregates
  - [x] Reports: summary
  - [ ] Reports: cash flow, budget performance, comparative
  - [ ] Accounts: balances, types; balance recalculation hooks
- **Validation & errors**
  - [x] Zod request validation; consistent error schema (core endpoints)
  - [x] Rate limiting per IP/tenant; audit auth events
- **Performance & caching**
  - [ ] PgBouncer config, connection pool hygiene
  - [ ] Redis caching for heavy aggregates (tenant+filters keys)
- **Observability & hardening**
  - [x] Pino structured logs with requestId, userId, tenantId
  - [ ] Future tracing (OpenTelemetry hooks)
  - [x] CORS allowlist, Helmet tuning, payload size limits

### Data layer (Prisma/Postgres)
- [ ] Indexes on (tenantId, createdAt), (tenantId, type), and filters
- [ ] Optional materialized views for report speed
- [x] Seed data: realistic multi-tenant fixtures

### Testing
- [x] Unit: finance calculator/aggregator, auth utils
- [ ] Integration: auth, transactions, budgets, reports
- [ ] E2E: register→dashboard→transactions→logout flows (in progress; Playwright config + basic auth tests)

### CI/CD & DevOps
- [ ] Matrix CI for `api` and `web`: lint, typecheck, test, build, SCA
- [ ] Build and push separate images to GHCR; preview deploys for web (stubbed; push disabled)
- [ ] Secrets management; health checks; environment promotions

### Documentation
- [ ] Keep Swagger in sync; generate frontend types from OpenAPI
- [x] Update SECURITY_FRONTEND after cookie-auth migration
- [ ] Runbooks: onboarding, env vars, migration/rollback, incident response
- [ ] Diagrams: fix Mermaid PNG export; keep updated

### Cleanup/housekeeping
- [ ] Remove duplicate lockfile `web/package-lock.json`
- [ ] Re-enable TS strict mode on backend after type stabilization
- [ ] Enforce security-focused ESLint rules across apps

## Milestones
- **M0**: Monorepo scaffolding; headers; SSR guard; auth pages — Completed
- **M1**: Dashboard wired to summary; charts; skeletons — In progress (summary + charts done)
- **M2**: Transactions table + CRUD
- **M3**: Budgets list + detail
- **M4**: Reports pages + CSV export
- **M5**: Settings + tenant switcher; a11y pass; i18n basics
- **M6 (opt)**: Landing + 3D hero; polish

