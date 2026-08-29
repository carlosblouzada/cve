"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type Theme = "light" | "dark";

const STORAGE_KEY = "cve-theme";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* ignore */
  }
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={className}
    >
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path
        d="M12 2v2.5M12 19.5V22M4.22 4.22l1.77 1.77M18.01 18.01l1.77 1.77M2 12h2.5M19.5 12H22M4.22 19.78l1.77-1.77M18.01 5.99l1.77-1.77"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={className}
    >
      <path
        d="M21 14.5A7.5 7.5 0 0 1 9.5 3.5a7.5 7.5 0 1 0 11.5 11Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = getStoredTheme();
    setTheme(stored);
    applyTheme(stored);
    setReady(true);
  }, []);

  function pick(next: Theme) {
    if (next === theme) return;
    setTheme(next);
    applyTheme(next);
  }

  return (
    <div
      className={cn(
        "inline-flex rounded-xl border-2 border-[var(--signal)]/35 bg-[var(--ink-elevated)] p-1 shadow-[0_0_0_1px_var(--line)]",
        !ready && "opacity-0",
        className,
      )}
      role="group"
      aria-label="Tema da interface"
    >
      <button
        type="button"
        onClick={() => pick("light")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold uppercase tracking-wide transition sm:px-3",
          theme === "light"
            ? "bg-[var(--signal)] text-[#1a1200] shadow-[0_0_16px_var(--signal-glow)]"
            : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
        )}
        aria-pressed={theme === "light"}
        aria-label="Modo claro"
        title="Modo claro"
      >
        <SunIcon />
        <span>Claro</span>
      </button>
      <button
        type="button"
        onClick={() => pick("dark")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold uppercase tracking-wide transition sm:px-3",
          theme === "dark"
            ? "bg-[var(--signal)] text-[#1a1200] shadow-[0_0_16px_var(--signal-glow)]"
            : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
        )}
        aria-pressed={theme === "dark"}
        aria-label="Modo escuro"
        title="Modo escuro"
      >
        <MoonIcon />
        <span>Escuro</span>
      </button>
    </div>
  );
}
