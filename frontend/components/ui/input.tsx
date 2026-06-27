import { cn } from "@/lib/utils";
import { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, ...props }, ref) => (
    <div className="relative flex items-center">
      {icon && (
        <div className="absolute left-2.5 text-muted-foreground pointer-events-none">{icon}</div>
      )}
      <input
        ref={ref}
        className={cn(
          "flex h-8 w-full rounded-md border border-input bg-bg-elevated px-3 py-1 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed transition-colors",
          icon && "pl-8",
          className
        )}
        {...props}
      />
    </div>
  )
);
Input.displayName = "Input";
