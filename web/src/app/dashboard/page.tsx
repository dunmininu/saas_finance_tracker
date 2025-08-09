"use client";

import Card from "@/components/ui/Card";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import MonthlyTrend from "@/components/charts/MonthlyTrend";
import BudgetUtilizationDonut from "@/components/charts/BudgetUtilizationDonut";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<null | Awaited<ReturnType<typeof api.reports.summary>>>(null);
  const [trends, setTrends] = useState<null | Awaited<ReturnType<typeof api.reports.comprehensive>>>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.reports.summary();
        setSummary(res);
        const comp = await api.reports.comprehensive();
        setTrends(comp);
      } catch (e) {
        setError("Failed to load summary");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold tracking-tight">Overview</h2>
      <section className="kpi-grid">
        {loading && [1,2,3,4].map((i) => <Card key={i}>Loading…</Card>)}
        {!loading && error && <Card>{error}</Card>}
        {!loading && summary && (
          <>
            <Card>
              <div className="text-sm text-black/60 dark:text-white/60">Income (month)</div>
              <div className="mt-1 text-2xl font-semibold">{summary.data.monthlyIncome.toLocaleString()}</div>
            </Card>
            <Card>
              <div className="text-sm text-black/60 dark:text-white/60">Expenses (month)</div>
              <div className="mt-1 text-2xl font-semibold">{summary.data.monthlyExpenses.toLocaleString()}</div>
            </Card>
            <Card>
              <div className="text-sm text-black/60 dark:text-white/60">Net (month)</div>
              <div className="mt-1 text-2xl font-semibold">{summary.data.monthlyNet.toLocaleString()}</div>
            </Card>
            <Card>
              <div className="text-sm text-black/60 dark:text-white/60">Total Balance</div>
              <div className="mt-1 text-2xl font-semibold">{summary.data.totalBalance.toLocaleString()}</div>
            </Card>
          </>
        )}
      </section>
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {trends ? (
          <MonthlyTrend data={trends.data.monthlyTrends} />
        ) : (
          <Card className="min-h-[220px]">Trend</Card>
        )}
        {summary ? (
          <BudgetUtilizationDonut items={summary.data.budgetStatus} />
        ) : (
          <Card className="min-h-[220px]">Budget Utilization</Card>
        )}
      </section>
    </div>
  );
}


