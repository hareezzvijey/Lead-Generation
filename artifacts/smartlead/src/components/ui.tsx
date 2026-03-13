import React, { ButtonHTMLAttributes, InputHTMLAttributes } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Link } from "wouter";
import { Loader2 } from "lucide-react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "outline" | "ghost" | "danger", size?: "sm" | "md" | "lg", isLoading?: boolean }
>(({ className, variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
  const variants = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(0,229,160,0.3)] hover:shadow-[0_0_25px_rgba(0,229,160,0.5)] border border-transparent",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-primary/20",
    outline: "bg-transparent text-primary border border-primary hover:bg-primary/10",
    ghost: "bg-transparent text-foreground hover:bg-white/5 border border-transparent",
    danger: "bg-destructive/10 text-destructive border border-destructive/30 hover:bg-destructive/20",
  };

  const sizes = {
    sm: "h-9 px-4 text-sm",
    md: "h-11 px-6 text-base",
    lg: "h-14 px-8 text-lg font-semibold",
  };

  return (
    <button
      ref={ref}
      disabled={disabled || isLoading}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});
Button.displayName = "Button";

export const Input = React.forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-12 w-full rounded-lg border border-primary/20 bg-input/50 px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all duration-200",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export const Card = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("glass-card rounded-2xl p-6", className)} {...props}>
    {children}
  </div>
);

export const Badge = ({ children, variant = "default", className }: { children: React.ReactNode, variant?: "default" | "success" | "warning" | "danger" | "outline", className?: string }) => {
  const variants = {
    default: "bg-primary/20 text-primary border-primary/30",
    success: "bg-success/20 text-success border-success/30",
    warning: "bg-warning/20 text-warning border-warning/30",
    danger: "bg-destructive/20 text-destructive border-destructive/30",
    outline: "bg-transparent text-foreground border-border",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors", variants[variant], className)}>
      {children}
    </span>
  );
};

export const ScoreBadge = ({ score }: { score: number }) => {
  let variant: "success" | "warning" | "danger" | "default" = "danger";
  if (score >= 80) variant = "success";
  else if (score >= 60) variant = "default"; // blue/teal
  else if (score >= 40) variant = "warning";

  return (
    <div className={cn(
      "flex flex-col items-center justify-center rounded-xl p-3 border shadow-inner",
      variant === "success" ? "bg-success/10 border-success/30 text-success" :
      variant === "default" ? "bg-primary/10 border-primary/30 text-primary" :
      variant === "warning" ? "bg-warning/10 border-warning/30 text-warning" :
      "bg-destructive/10 border-destructive/30 text-destructive"
    )}>
      <span className="text-2xl font-display font-bold leading-none">{score}</span>
      <span className="text-[10px] uppercase tracking-wider opacity-80 mt-1">Score</span>
    </div>
  );
};
