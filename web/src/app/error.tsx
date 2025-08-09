"use client";

export default function Error({ error }: { error: Error & { digest?: string } }) {
  return (
    <div className="space-y-2 p-6">
      <h2 className="text-2xl font-semibold">Something went wrong</h2>
      <p className="text-sm text-black/60 dark:text-white/60">{error.message}</p>
    </div>
  );
}


