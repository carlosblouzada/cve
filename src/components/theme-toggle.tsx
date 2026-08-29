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

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 14.5A7.5 7.5 0 0 1 9.5 3.5a7.5 7.5 0 1 0 11.5 11Z"
        fill="currentColor"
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

  function iconBtn(active: boolean) {
    return cn(
      "flex h-8 w-8 items-center justify-center rounded-lg transition",
      active
        ? "bg-[var(--signal)] text-[#1a1200]"
        : "text-[var(--muted)] hover:text-[var(--text)]",
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)] p-0.5",
        !ready && "opacity-0",
        className,
      )}
      role="group"
      aria-label="Tema da interface"
    >
      <button
        type="button"
        onClick={() => pick("light")}
        className={iconBtn(theme === "light")}
        aria-pressed={theme === "light"}
        aria-label="Modo claro"
        title="Modo claro"
      >
        <SunIcon />
      </button>
      <button
        type="button"
        onClick={() => pick("dark")}
        className={iconBtn(theme === "dark")}
        aria-pressed={theme === "dark"}
        aria-label="Modo escuro"
        title="Modo escuro"
      >
        <MoonIcon />
      </button>
    </div>
  );
}
