"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function LiveRefreshIndicator({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [lastRefreshAt, setLastRefreshAt] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      startTransition(() => {
        router.refresh();
        setLastRefreshAt(Date.now());
      });
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [intervalMs, router, startTransition]);

  return (
    <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-white/65">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${isPending ? "bg-amber-300" : "bg-signal"}`} />
        <span>{isPending ? "Refreshing live data..." : "Listening for new risk signals"}</span>
      </div>
      <span className="text-xs uppercase tracking-[0.16em] text-white/40">
        refreshes every {Math.round(intervalMs / 1000)}s
      </span>
    </div>
  );
}
