import * as React from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("p-10 text-center", className)}>
      {icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[#343143] bg-[#191925] text-[#A78BFA]">
          {icon}
        </div>
      )}
      <p className="font-heading text-sm font-semibold text-[#FAF9FF]">
        {title}
      </p>
      {description && (
        <p className="mt-1 text-sm text-[#C0BDCC] max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2.5 rounded-xl border border-[#343143] bg-[#13131D] p-8 text-sm text-[#C0BDCC]",
        className
      )}
    >
      <Loader2 className="h-4 w-4 animate-spin text-[#A78BFA]" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-[#FB7185]/45 bg-[#FB7185]/15 px-4 py-3 text-sm text-[#FFD4DC]",
        className
      )}
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#FB7185]" />
      <span>{message}</span>
    </div>
  );
}
