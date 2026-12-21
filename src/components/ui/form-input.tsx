import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, id, className, ...props }, ref) => {
    return (
      <div className={cn("space-y-1.5", className)}>
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} ref={ref} {...props} />
        {error && <p className="text-xs text-[#FB7185]">{error}</p>}
      </div>
    );
  }
);
FormInput.displayName = "FormInput";
