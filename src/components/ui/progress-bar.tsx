import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  tone?: "primary" | "success" | "warning" | "danger";
}

export function ProgressBar({
  value,
  max = 100,
  className,
  tone = "primary",
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
  const barColor =
    tone === "success"
      ? "bg-[#34D399]"
      : tone === "warning"
      ? "bg-[#FBBF24]"
      : tone === "danger"
      ? "bg-[#FB7185]"
      : "aurora-gradient";

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-[#282636] border border-[#343143]",
        className
      )}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300", barColor)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
