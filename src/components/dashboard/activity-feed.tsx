"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatRelativeMinutes } from "@/lib/utils";

interface ActivityFeedProps {
  signals: Array<{
    id: string;
    provider: string;
    signalType: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    summary: string;
    scoreDelta: number;
    detectedMinutesAgo: number;
    impactWeight: number;
  }>;
}

const PAGE_SIZE = 4;

export function ActivityFeed({ signals }: ActivityFeedProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [signals]);

  useEffect(() => {
    const node = loadMoreRef.current;

    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];

        if (first?.isIntersecting) {
          setVisibleCount((current) => Math.min(current + PAGE_SIZE, signals.length));
        }
      },
      {
        rootMargin: "120px"
      }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [signals.length]);

  const visibleSignals = useMemo(() => signals.slice(0, visibleCount), [signals, visibleCount]);
  const hasMore = visibleCount < signals.length;

  return (
    <Card className="flex h-[540px] flex-col">
      <div className="shrink-0">
        <h2 className="text-xl font-semibold text-white">Recent signals</h2>
        <p className="mt-1 text-sm text-white/60">
          Live identity, messaging, and browser events prioritized by recency and score impact.
        </p>
      </div>

      <div className="mt-6 flex-1 overflow-y-auto pr-2">
        <div className="space-y-4">
          {visibleSignals.map((signal) => (
            <div key={signal.id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{signal.provider}</span>
                    <Badge variant={signal.severity}>{signal.severity}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-white/75">{signal.summary}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-ember">+{signal.scoreDelta}</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-white/35">
                    {formatRelativeMinutes(signal.detectedMinutesAgo)}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {hasMore ? (
            <div
              ref={loadMoreRef}
              className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-center text-xs uppercase tracking-[0.16em] text-white/35"
            >
              Loading more signals...
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-center text-xs uppercase tracking-[0.16em] text-white/35">
              End of signal history
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
