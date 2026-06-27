import { cn } from "@/lib/utils";
import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "ghost" | "outline" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  asChild?: boolean;
}

const variants = {
  default: "bg-accent text-white hover:bg-accent-hover shadow-sm",
  ghost: "hover:bg-bg-elevated text-text-secondary hover:text-text-primary",
  outline: "border border-border hover:bg-bg-elevated text-text-secondary hover:text-text-primary",
  destructive: "bg-red-600/80 hover:bg-red-600 text-white",
  link: "text-accent hover:underline underline-offset-2 p-0 h-auto",
};

const sizes = {
  sm: "h-7 px-2.5 text-xs rounded-md gap-1.5",
  md: "h-8 px-3 text-sm rounded-md gap-2",
  lg: "h-9 px-4 text-sm rounded-md gap-2",
  icon: "h-7 w-7 rounded-md",
};

const baseClass = "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none select-none";

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", loading, children, disabled, asChild, ...props }, ref) => {
    const cls = cn(baseClass, variants[variant], sizes[size], className);

    if (asChild) {
      // Slot merges props onto the single child element — no spinner allowed here
      return (
        <Slot ref={ref as any} className={cls} {...props}>
          {children}
        </Slot>
      );
    }

    return (
      <button ref={ref} disabled={disabled || loading} className={cls} {...props}>
        {loading && (
          <svg className="animate-spin -ml-0.5 h-3 w-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
