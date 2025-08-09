## Frontend State Management Strategy

Target: predictable, secure, and scalable state for a multi-tenant finance app. Keep server-state and UI-state separate.

### Principles
- Prefer server as the source of truth. Cache, don’t clone.
- Separate concerns: server state (remote, cacheable) vs UI state (ephemeral, local).
- Keep tokens in httpOnly cookies (backend) to avoid XSS access; client only keeps minimal session flags.
- Zod-validate responses at the boundary; map to UI models.

### Libraries
- Server state: TanStack Query
- Forms: React Hook Form + Zod
- UI state (lightweight): Zustand or React Context (for theme, tenant, toasts)

### Directory layout (web/src)
```
lib/
  api.ts            # fetch wrapper (already present)
  queryClient.ts    # createQueryClient + defaults
  zod/
    auth.ts
    transactions.ts
    budgets.ts
features/
  auth/
    hooks.ts        # useAuth, useProfile
    forms/
  transactions/
    hooks.ts        # useTransactions(filters), useCreateTransaction, ...
  budgets/
    hooks.ts
  reports/
    hooks.ts        # useSummaryReport, useCashFlowReport, ...
state/
  tenant.ts         # TenantContext/Zustand store
  ui.ts             # theme, toasts (if not using a lib)
```

### Query keys (include tenant)
- auth: ["auth", "profile"]
- transactions: ["transactions", { tenantId, page, filtersHash }]
- budgets: ["budgets", { tenantId, period }]
- reports: ["reports", "summary", { tenantId, range }]

Include tenantId in every key. On tenant switch, invalidate all keys with that tenant.

### TanStack Query defaults
- staleTime: 30–120s for list/read endpoints; 0 for highly dynamic
- refetchOnWindowFocus: false (finance data not critical to refresh on focus)
- retry: 2 with exponential backoff; no retry for 4xx
- suspense: enabled per boundary (optional)
- Background refetch on network reconnect

### Optimistic updates
- Transactions/Budgets create/update/delete: optimistic mutation with rollback on error
- Use functional updates and keep list pages in sync via cache update helpers

### Pagination & filters
- Transactions: server pagination; keep filters in URL (search params) and in query key
- Infinite queries for long lists; virtualized table for performance

### Forms
- React Hook Form + Zod resolvers
- Server errors mapped to field errors; generic message fallback
- Prevent double submits; disable on pending

### Session & auth
- HttpOnly cookie tokens (backend change). Client uses /auth/profile to detect session.
- useAuth() hook exposes user, status, login, logout (calls API). No tokens in localStorage.
- SSR/Edge middleware redirects unauthenticated users to /login.

### Tenant state
- TenantContext or Zustand store to hold current tenant
- Hydrate from profile on load; persist lightweight ID in session storage
- Invalidate queries on tenant change

### Error handling
- Global error boundary; per-feature error components
- Network errors surfaced via toast; sensitive details redacted

### Performance notes
- Memoize heavy components; use select in queries to derive light views
- Avoid passing large arrays through contexts
- Defer charts until visible (IntersectionObserver)

### Real-time (optional)
- For live dashboards, add SSE or WebSocket channel; hydrate via Query cache updates

### Checklist (execution)
- [ ] Add TanStack Query provider (QueryClientProvider) and client defaults
- [ ] Implement TenantContext (or Zustand) and hook it into nav switcher
- [ ] Build useAuth, useProfile, SSR guard (middleware) to protect routes
- [ ] Implement transactions hooks with pagination/filter syncing and optimistic mutations
- [ ] Implement budgets hooks and detail view caching
- [ ] Implement reports hooks with keyed ranges and memoized transforms
- [ ] Add Zod schemas for all API responses; decode in api.ts
- [ ] Add error/toast patterns and global error boundary
- [ ] Add virtualization for transaction tables
- [ ] Add tests for hooks (mocks) and SSR guard behavior


