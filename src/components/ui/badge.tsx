import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#3E3A52] bg-[#191925] text-[#C0BDCC]",
        indigo: "border-[#A78BFA]/45 bg-[#A78BFA]/15 text-[#D0BFFF]",
        sky: "border-[#38BDF8]/45 bg-[#38BDF8]/15 text-[#7DD3FC]",
        pink: "border-[#EC4899]/45 bg-[#EC4899]/15 text-[#F472B6]",
        success: "border-[#34D399]/45 bg-[#34D399]/15 text-[#6EE7B7]",
        warning: "border-[#FBBF24]/45 bg-[#FBBF24]/15 text-[#FCD34D]",
        danger: "border-[#FB7185]/45 bg-[#FB7185]/15 text-[#FDA4AF]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
