import { Button } from "@/components/ui/Button";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-2 items-center">
        <div className="space-y-6">
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
            Unify your finances
          </h1>
          <p className="text-base text-black/70 dark:text-white/70 max-w-[52ch]">
            Single account for all your payments. Track transactions, budgets,
            and reports across tenants with a clean, fast, trustworthy UI.
          </p>
          <div className="flex gap-3">
            <Button>Get Started</Button>
            <Button variant="ghost">View Docs</Button>
          </div>
        </div>
        <div className="card min-h-[260px]" />
      </section>

      <section className="kpi-grid">
        {["Income", "Expenses", "Net", "Savings Rate"].map((label) => (
          <div className="card" key={label}>
            <div className="text-sm text-black/60 dark:text-white/60">
              {label}
            </div>
            <div className="mt-1 text-2xl font-semibold">—</div>
          </div>
        ))}
      </section>
    </div>
  );
}
