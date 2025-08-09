"use client";

import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { api, AuthUser } from "@/lib/api";

export default function ProfilePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.profile();
        setUser(res.data);
      } catch (e) {
        setError("Failed to load profile");
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight">Profile</h2>
      <Card>
        {error && <div className="text-sm text-red-600">{error}</div>}
        {!error && !user && <div className="text-sm">Loading...</div>}
        {user && (
          <div className="text-sm">
            <div>Email: {user.email}</div>
            <div>Name: {user.firstName} {user.lastName}</div>
            <div>Role: {user.role}</div>
            <div>Tenant: {user.tenantId}</div>
          </div>
        )}
      </Card>
    </div>
  );
}


