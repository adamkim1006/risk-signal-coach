import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

const badgeStyles: Record<string, string> = {
  LOW: "bg-signal/15 text-signal",
  MEDIUM: "bg-aurora/15 text-aurora",
  HIGH: "bg-amber-400/15 text-amber-300",
  CRITICAL: "bg-ember/15 text-ember",
  READY: "bg-aurora/15 text-aurora",
  RUNNING: "bg-signal/15 text-signal",
  DRAFT: "bg-white/10 text-white/70",
  SLACK: "bg-slate-500/20 text-white",
  TEAMS: "bg-indigo-400/15 text-indigo-200",
  LMS: "bg-cyan-400/15 text-cyan-200"
};

export function Badge({
  className,
  children,
  variant,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]",
        badgeStyles[variant] ?? "bg-white/10 text-white/70",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
