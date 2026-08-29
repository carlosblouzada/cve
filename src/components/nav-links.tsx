"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { debugLog } from "@/lib/debug-log";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Início" },
  { href: "/simulado", label: "Simulado" },
  { href: "/treino", label: "Treino" },
  { href: "/ranking", label: "Ranking" },
  { href: "/medalhas", label: "Medalhas" },
  { href: "/turmas", label: "Turmas" },
  { href: "/historico", label: "Histórico" },
];

export function NavLinks({ isAdmin }: { isAdmin?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const items = [
    ...links,
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  function onNavClick(href: string) {
    // #region agent log
    debugLog({
      location: "nav-links.tsx:click",
      message: "nav link clicked",
      data: { href, from: pathname, clickTs: Date.now() },
      hypothesisId: "H-D",
      runId: "post-fix",
    });
    // #endregion
  }

  function linkClass(href: string, mobile = false) {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return cn(
      "rounded-lg transition",
      mobile ? "block px-3 py-2.5 text-base" : "px-2.5 py-1.5",
      active
        ? "bg-[var(--signal-soft)] text-[var(--signal)]"
        : href === "/admin"
          ? "text-[var(--signal)]/80 hover:bg-[var(--hover)]"
          : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
    );
  }

  return (
    <div className="relative">
      {/* Desktop */}
      <nav className="hidden items-center gap-0.5 text-sm md:flex">
        {items.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={linkClass(link.href)}
            onClick={() => onNavClick(link.href)}
          >
            {link.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={logout}
          className="rounded-lg px-2.5 py-1.5 text-[var(--muted)] transition hover:bg-[var(--hover)] hover:text-[var(--text)]"
        >
          Sair
        </button>
      </nav>

      {/* Mobile toggle */}
      <button
        type="button"
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)] text-[var(--text)] md:hidden"
        aria-expanded={open}
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/45 md:hidden"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
          />
          <nav className="absolute right-0 top-full z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-2xl border border-[var(--line)] bg-[var(--ink-panel)] p-2 shadow-[var(--shadow)] md:hidden">
            {items.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={linkClass(link.href, true)}
                onClick={() => {
                  onNavClick(link.href);
                  setOpen(false);
                }}
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={logout}
              className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-base text-[var(--muted)] transition hover:bg-[var(--hover)] hover:text-[var(--text)]"
            >
              Sair
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
