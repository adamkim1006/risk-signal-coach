import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Button({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-signal px-4 py-2 text-sm font-semibold text-ink transition hover:bg-signal/90",
        className
      )}
      {...props}
    />
  );
}
