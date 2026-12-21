import * as React from "react";
import { CheckCircle2, Info, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToastProps {
  message: string;
  variant?: "success" | "error" | "info";
  className?: string;
}

export function Toast({ message, variant = "info", className }: ToastProps) {
  const styles =
    variant === "success"
      ? "border-[#34D399]/45 bg-[#34D399]/15 text-[#A7F3D0]"
      : variant === "error"
      ? "border-[#FB7185]/45 bg-[#FB7185]/15 text-[#FFD4DC]"
      : "border-[#38BDF8]/45 bg-[#38BDF8]/15 text-[#BAE6FD]";

  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "error"
      ? AlertCircle
      : Info;

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm",
        styles,
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}
