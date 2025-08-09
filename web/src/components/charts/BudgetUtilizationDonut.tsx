"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

type BudgetItem = { name: string; status: string; utilization: number };

const COLORS: Record<string, string> = {
  'on-track': '#16a34a',
  'under-budget': '#0ea5e9',
  'over-budget': '#dc2626',
};

export function BudgetUtilizationDonut({ items }: { items: BudgetItem[] }) {
  const counts = items.reduce<Record<string, number>>((acc, b) => {
    acc[b.status] = (acc[b.status] || 0) + 1;
    return acc;
  }, {});
  const data = Object.entries(counts).map(([status, value]) => ({ status, value }));

  return (
    <div className="card min-h-[220px]">
      <div className="text-sm text-black/60 dark:text-white/60 mb-2">Budget Status</div>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="status" innerRadius={45} outerRadius={70}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={COLORS[entry.status] || '#8884d8'} />
            ))}
          </Pie>
          <Tooltip />
          <Legend verticalAlign="bottom" height={24} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default BudgetUtilizationDonut;


