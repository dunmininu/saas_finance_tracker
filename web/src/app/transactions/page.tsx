"use client";

import Card from "@/components/ui/Card";
import TransactionsTable from "@/components/data/TransactionsTable";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function TransactionsPage() {
  type Txn = Parameters<typeof TransactionsTable>[0]['data'][number];
  const [data, setData] = useState<Txn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.transactions.list({ page: 1, limit: 20 });
        setData(res.data.data);
      } catch (e) {
        setError("Failed to load transactions");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight">Transactions</h2>
      <Card>
        <div className="text-sm text-black/60 dark:text-white/60">Filters</div>
      </Card>
      {loading && <Card>Loading…</Card>}
      {error && <Card>{error}</Card>}
      {!loading && !error && <TransactionsTable data={data} />}
    </div>
  );
}


