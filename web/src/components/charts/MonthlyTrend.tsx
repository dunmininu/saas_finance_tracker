"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

type TrendPoint = { month: string; income: number; expenses: number; net: number };

export function MonthlyTrend({ data }: { data: TrendPoint[] }) {
  return (
    <div className="card min-h-[220px]">
      <div className="text-sm text-black/60 dark:text-white/60 mb-2">Monthly Trend</div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line type="monotone" dataKey="income" stroke="#16a34a" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="expenses" stroke="#dc2626" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="net" stroke="#0ea5e9" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default MonthlyTrend;


