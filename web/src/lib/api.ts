import { z } from "zod";

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  role: z.string(),
  tenantId: z.string(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const ApiResponseSchema = <T extends z.ZodTypeAny>(inner: T) =>
  z.object({ message: z.string(), data: inner });
export type ApiResponse<T> = { message: string; data: T };

let accessToken: string | null = null;
let refreshToken: string | null = null;
const COOKIE_AUTH = process.env.NEXT_PUBLIC_COOKIE_AUTH === "true";
const CSRF_HEADER = process.env.NEXT_PUBLIC_CSRF_HEADER || "x-csrf-token";
const CSRF_TOKEN = process.env.NEXT_PUBLIC_CSRF_TOKEN || "dev-csrf";

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()\[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setTokens(tokens: AuthTokens) {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  // Bearer mode: attempt to hydrate from non-HTTP cookie if in-memory is empty
  if (!COOKIE_AUTH) {
    if (!accessToken) accessToken = readCookie('accessToken');
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  }
  // attach CSRF header on mutating requests when using cookies
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    headers[CSRF_HEADER] = CSRF_TOKEN;
  }

  const res = await fetch(path, { ...options, headers, credentials: "include" });
  if (!COOKIE_AUTH && res.status === 401 && refreshToken) {
    const refreshRes = await fetch("/api/v1/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (refreshRes.ok) {
      const body = (await refreshRes.json()) as ApiResponse<{ accessToken: string }>;
      accessToken = body.data.accessToken;
      // retry original request
      headers["Authorization"] = `Bearer ${accessToken}`;
      const retry = await fetch(path, { ...options, headers, credentials: "include" });
      if (!retry.ok) throw new Error(await retry.text());
      return (await retry.json()) as T;
    }
  }
  if (!res.ok) throw new Error(await res.text());
  const json = await res.json();
  return json as T;
}

export const api = {
  register(payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    tenantName: string;
  }) {
    return request<
      ApiResponse<{ user: AuthUser }> | ApiResponse<{ user: AuthUser; tokens: AuthTokens }>
    >(
      "/api/v1/auth/register",
      { method: "POST", body: JSON.stringify(payload) }
    ).then((r) => {
      const unionSchema = z.union([
        ApiResponseSchema(z.object({ user: AuthUserSchema, tokens: AuthTokensSchema })),
        ApiResponseSchema(z.object({ user: AuthUserSchema })),
      ]);
      return unionSchema.parse(r);
    });
  },
  transactions: {
    list(params: {
      page?: number;
      limit?: number;
      accountId?: string;
      category?: string;
      type?: 'income' | 'expense';
      startDate?: string;
      endDate?: string;
    }) {
      const Amount = z.union([z.number(), z.string()]);
      const AccountSchema = z
        .object({ id: z.string(), name: z.string(), type: z.string() })
        .partial();
      const TransactionSchema = z.object({
        id: z.string(),
        accountId: z.string(),
        description: z.string(),
        amount: Amount,
        type: z.union([z.literal('income'), z.literal('expense')]),
        category: z.string(),
        transactionDate: z.string(),
        status: z.string().optional(),
        account: AccountSchema.optional(),
      });
      const Pagination = z.object({
        page: z.number(),
        limit: z.number(),
        total: z.number(),
        totalPages: z.number(),
        hasNext: z.boolean(),
        hasPrev: z.boolean(),
      });
      const RespSchema = ApiResponseSchema(
        z.object({ data: z.array(TransactionSchema), pagination: Pagination })
      );

      const qs = new URLSearchParams();
      Object.entries(params || {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      });
      const url = `/api/v1/transactions${qs.toString() ? `?${qs.toString()}` : ''}`;
      return request<z.infer<typeof RespSchema>>(url).then((r) => RespSchema.parse(r));
    },
  },
  login(payload: { email: string; password: string }) {
    return request<
      ApiResponse<{ user: AuthUser }> | ApiResponse<{ user: AuthUser; tokens: AuthTokens }>
    >(
      "/api/v1/auth/login",
      { method: "POST", body: JSON.stringify(payload) }
    ).then((r) => {
      const unionSchema = z.union([
        ApiResponseSchema(z.object({ user: AuthUserSchema, tokens: AuthTokensSchema })),
        ApiResponseSchema(z.object({ user: AuthUserSchema })),
      ]);
      return unionSchema.parse(r);
    });
  },
  profile() {
    return request<ApiResponse<AuthUser>>("/api/v1/auth/profile").then((r) => {
      const schema = ApiResponseSchema(AuthUserSchema);
      return schema.parse(r);
    });
  },
  reports: {
    summary() {
      const SummarySchema = z.object({
        totalBalance: z.number(),
        monthlyIncome: z.number(),
        monthlyExpenses: z.number(),
        monthlyNet: z.number(),
        topCategories: z.array(z.object({ category: z.string(), amount: z.number() })),
        budgetStatus: z.array(z.object({ name: z.string(), status: z.string(), utilization: z.number() })),
      });
      return request<ApiResponse<z.infer<typeof SummarySchema>>>(
        "/api/v1/reports/summary"
      ).then((r) => ApiResponseSchema(SummarySchema).parse(r));
    },
    comprehensive(params?: { startDate?: string; endDate?: string }) {
      const TrendSchema = z.array(
        z.object({ month: z.string(), income: z.number(), expenses: z.number(), net: z.number() })
      );
      const RespSchema = ApiResponseSchema(
        z.object({
          monthlyTrends: TrendSchema,
        })
      );
      const qs = new URLSearchParams();
      if (params?.startDate) qs.set('startDate', params.startDate);
      if (params?.endDate) qs.set('endDate', params.endDate);
      const url = `/api/v1/reports/comprehensive${qs.toString() ? `?${qs.toString()}` : ''}`;
      return request<z.infer<typeof RespSchema>>(url).then((r) => RespSchema.parse(r));
    },
  },
  logout() {
    return request<ApiResponse<unknown>>("/api/v1/auth/logout", { method: "POST" });
  },
};


