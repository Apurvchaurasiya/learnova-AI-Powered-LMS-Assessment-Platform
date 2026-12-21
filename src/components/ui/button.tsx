import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090F] disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:
          "aurora-button text-white font-semibold shadow-sm hover:brightness-110 hover:shadow-[0_0_20px_rgba(217,70,239,0.32)] active:scale-[0.99]",
        aurora:
          "aurora-gradient text-white font-semibold shadow-sm hover:brightness-110 hover:shadow-[0_0_22px_rgba(139,92,246,0.35)] active:scale-[0.99]",
        secondary:
          "bg-[#222131] text-[#FAF9FF] border border-[#423E56] hover:bg-[#2B293D] hover:border-[#A78BFA]/60",
        outline:
          "border border-[#423E56] bg-[#161522] text-[#FAF9FF] hover:bg-[#222131] hover:border-[#A78BFA]/60",
        ghost:
          "text-[#C0BDCC] hover:bg-[#222131] hover:text-[#FAF9FF]",
        destructive:
          "bg-[#FB7185]/20 text-[#FFD4DC] border border-[#FB7185]/50 hover:bg-[#FB7185]/35 hover:text-white",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export const PrimaryButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "default", ...props }, ref) => (
    <Button ref={ref} variant={variant} {...props} />
  )
);
PrimaryButton.displayName = "PrimaryButton";

export const SecondaryButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "secondary", ...props }, ref) => (
    <Button ref={ref} variant={variant} {...props} />
  )
);
SecondaryButton.displayName = "SecondaryButton";

export const IconButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "outline", size = "icon", className, ...props }, ref) => (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      className={cn("h-8 w-8 text-[#FAF9FF]", className)}
      {...props}
    />
  )
);
IconButton.displayName = "IconButton";
