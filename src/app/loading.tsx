export default function Loading() {
  return (
    <div className="page-shell">
      <div className="page-content">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--header-bg)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="signal-dot shrink-0" aria-hidden />
              <div className="h-6 w-32 animate-pulse rounded-lg bg-[var(--ink-elevated)]" />
            </div>
            <div className="h-9 w-9 animate-pulse rounded-xl bg-[var(--ink-elevated)] md:hidden" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:py-9">
          <div className="space-y-4">
            <div className="h-4 w-24 animate-pulse rounded bg-[var(--ink-elevated)]" />
            <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--ink-elevated)]" />
            <div className="h-4 w-full max-w-md animate-pulse rounded bg-[var(--ink-elevated)]" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="surface h-28 animate-pulse" />
              <div className="surface h-28 animate-pulse" />
            </div>
            <div className="surface mt-2 h-40 animate-pulse" />
          </div>
        </main>
      </div>
    </div>
  );
}
