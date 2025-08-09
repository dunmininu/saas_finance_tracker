import Card from "@/components/ui/Card";

export default function BudgetsPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight">Budgets</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i}>
            <div className="text-sm text-black/60 dark:text-white/60">
              Budget {i + 1}
            </div>
            <div className="mt-1 text-xl font-semibold">—</div>
          </Card>
        ))}
      </div>
    </div>
  );
}


