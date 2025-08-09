"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { api, setTokens } from "@/lib/api";
import { useRouter } from "next/navigation";
import { z } from "zod";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      z
        .object({
          email: z.string().email(),
          password: z.string().min(8),
          firstName: z.string().min(1),
          lastName: z.string().min(1),
          tenantName: z.string().min(1),
        })
        .parse({ email, password, firstName, lastName, tenantName });
      const res = await api.register({
        email,
        password,
        firstName,
        lastName,
        tenantName,
      });
      if (process.env.NEXT_PUBLIC_COOKIE_AUTH !== "true" && 'tokens' in res.data) {
        setTokens(res.data.tokens);
        // TEMP: set client cookie so SSR middleware can guard in bearer mode only
        document.cookie = `accessToken=${res.data.tokens.accessToken}; Path=/; SameSite=Lax`;
      }
      router.push("/dashboard");
    } catch (err) {
      setError("Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-2xl font-semibold tracking-tight mb-4">Register</h2>
      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">First name</label>
              <input
                className="w-full h-10 px-3 rounded-md border border-black/10 dark:border-white/10 bg-transparent"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Last name</label>
              <input
                className="w-full h-10 px-3 rounded-md border border-black/10 dark:border-white/10 bg-transparent"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              type="email"
              className="w-full h-10 px-3 rounded-md border border-black/10 dark:border-white/10 bg-transparent"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              type="password"
              className="w-full h-10 px-3 rounded-md border border-black/10 dark:border-white/10 bg-transparent"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Tenant name</label>
            <input
              className="w-full h-10 px-3 rounded-md border border-black/10 dark:border-white/10 bg-transparent"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              required
            />
          </div>
          {error && (
            <div className="text-sm text-red-600 dark:text-red-400">{error}</div>
          )}
          <Button disabled={loading}>{loading ? "Creating..." : "Create account"}</Button>
        </form>
      </Card>
    </div>
  );
}


