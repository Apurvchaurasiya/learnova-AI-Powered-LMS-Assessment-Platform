import * as React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-[#343143] bg-[#13131D] p-5 transition-colors hover:border-[#4A4560]",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] aurora-gradient opacity-65"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[#C0BDCC]">
          {label}
        </span>
        {icon && <span>{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="font-heading text-2xl font-semibold tracking-tight text-[#FAF9FF] font-mono">
          {value}
        </span>
        {sublabel && (
          <span className="text-xs font-mono text-[#C0BDCC]">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
