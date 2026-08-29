import Link from "next/link";
import { cn } from "@/lib/utils";

export function AppShell({
  children,
  nav,
}: {
  children: React.ReactNode;
  nav?: React.ReactNode;
}) {
  return (
    <div className="page-shell">
      <div className="page-content">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--ink)_82%,transparent)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
            <Link
              href="/dashboard"
              className="group flex min-w-0 items-center gap-2.5"
            >
              <span className="signal-dot shrink-0" aria-hidden />
              <span className="display truncate text-lg font-bold text-[var(--text)] transition group-hover:text-[var(--signal)] sm:text-xl">
                CVE Simulados
              </span>
            </Link>
            {nav}
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:py-9">{children}</main>
      </div>
    </div>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="page-content w-full max-w-md rise-in">{children}</div>
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("surface p-5 sm:p-6", className)}>{children}</div>;
}

export function Button({
  children,
  className,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const styles = {
    primary:
      "bg-[var(--signal)] text-[#1a1200] shadow-[0_0_24px_var(--signal-glow)] hover:brightness-110",
    secondary:
      "border border-[var(--line)] bg-[var(--ink-elevated)] text-[var(--text)] hover:border-[color-mix(in_srgb,var(--signal)_40%,var(--line))]",
    danger: "bg-[var(--bad)] text-white hover:brightness-110",
    ghost:
      "bg-transparent text-[var(--muted)] hover:bg-white/5 hover:text-[var(--text)]",
  }[variant];

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45",
        styles,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--signal)] focus:shadow-[0_0_0_3px_var(--signal-soft)]",
        className,
      )}
      {...props}
    />
  );
}

export function Label({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-sm font-medium text-[var(--muted)]"
    >
      {children}
    </label>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "success" | "danger" | "neutral" | "warn";
}) {
  const styles = {
    success:
      "bg-[var(--ok-soft)] text-[var(--ok)] ring-[color-mix(in_srgb,var(--ok)_35%,transparent)]",
    danger:
      "bg-[var(--bad-soft)] text-[var(--bad)] ring-[color-mix(in_srgb,var(--bad)_35%,transparent)]",
    warn: "bg-[var(--signal-soft)] text-[var(--signal)] ring-[color-mix(in_srgb,var(--signal)_35%,transparent)]",
    neutral: "bg-white/5 text-[var(--muted)] ring-[var(--line)]",
  }[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
        styles,
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="rise-in mb-6">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="display text-3xl font-bold sm:text-4xl">{title}</h1>
      {description && (
        <p className="muted mt-2 max-w-2xl text-sm sm:text-base">{description}</p>
      )}
    </div>
  );
}
