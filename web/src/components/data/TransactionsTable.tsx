"use client";

type Transaction = {
  id: string;
  description: string;
  amount: number | string;
  type: 'income' | 'expense';
  category: string;
  transactionDate: string;
  account?: { id?: string; name?: string; type?: string };
};

export default function TransactionsTable({ data }: { data: Transaction[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-black/60 dark:text-white/60">
            <th className="py-2 pr-4">Date</th>
            <th className="py-2 pr-4">Description</th>
            <th className="py-2 pr-4">Account</th>
            <th className="py-2 pr-4">Category</th>
            <th className="py-2 pr-4 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.map((t) => (
            <tr key={t.id} className="border-t border-black/10 dark:border-white/10">
              <td className="py-2 pr-4 whitespace-nowrap">{new Date(t.transactionDate).toLocaleDateString()}</td>
              <td className="py-2 pr-4">{t.description}</td>
              <td className="py-2 pr-4">{t.account?.name || '—'}</td>
              <td className="py-2 pr-4">{t.category}</td>
              <td className="py-2 pr-0 text-right">
                <span className={t.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                  {typeof t.amount === 'string' ? t.amount : t.amount.toLocaleString()}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


