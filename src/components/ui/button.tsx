import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--accent)] text-white border border-transparent hover:bg-[var(--accent-deep)] active:translate-y-px disabled:opacity-50",
  secondary:
    "bg-[var(--card)] text-fg border border-[var(--hair)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] active:translate-y-px disabled:opacity-50",
  ghost:
    "bg-transparent text-muted border border-transparent hover:text-fg hover:bg-[color-mix(in_srgb,var(--wash)_60%,transparent)] disabled:opacity-50",
  danger:
    "bg-transparent text-[var(--signal)] border border-[var(--hair)] hover:border-[var(--signal)] disabled:opacity-50",
  quiet:
    "bg-[color-mix(in_srgb,var(--wash)_70%,transparent)] text-[var(--accent-deep)] border border-transparent hover:bg-[var(--wash)] disabled:opacity-50",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium transition-all duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        "disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
    />
  );
}
