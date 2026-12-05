"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className={
        className ??
        "grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] bg-[var(--card)] text-muted transition hover:text-fg hover:border-[var(--accent)]"
      }
    >
      {dark ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}
