import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export const SearchInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <div className="relative flex-1">
    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#C0BDCC]" />
    <input
      ref={ref}
      className={cn(
        "flex h-9 w-full rounded-lg border border-[#3A364B] bg-[#191925] pl-9 pr-3 text-sm text-[#FAF9FF] placeholder:text-[#8E8A9E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/50 focus-visible:border-[#A78BFA]",
        className
      )}
      {...props}
    />
  </div>
));
SearchInput.displayName = "SearchInput";
