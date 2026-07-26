import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./Spinner";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  variant?: "primary" | "ghost";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, isLoading, disabled, variant = "primary", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        aria-busy={isLoading}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold",
          "transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500",
          "disabled:cursor-not-allowed disabled:opacity-60",
          variant === "primary" && "bg-indigo-600 text-white hover:bg-indigo-700",
          variant === "ghost" && "bg-transparent text-indigo-600 hover:bg-indigo-50",
          className,
        )}
        {...props}
      >
        {isLoading && <Spinner />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
