import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-xs text-[#C0BDCC]",
        className
      )}
    >
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#8E8A9E]" />}
          {item.href ? (
            <Link
              href={item.href}
              className="text-[#A78BFA] hover:text-[#D0BFFF] hover:underline transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[#FAF9FF] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
