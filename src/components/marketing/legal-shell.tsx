import Link from "next/link";

export function LegalShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-deep)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--bg-panel)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="panel-title text-sm text-[var(--amber)]">
            RapGenius AI Studio
          </Link>
          <nav className="flex flex-wrap gap-3 text-xs text-[var(--ink-muted)]">
            <Link href="/pricing">Pricing</Link>
            <Link href="/app">Open studio</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="panel-title text-3xl">{title}</h1>
        <div className="prose-legal mt-6 space-y-4 text-sm leading-relaxed text-[var(--ink-muted)]">
          {children}
        </div>
        <p className="mt-10 text-xs text-[var(--ink-muted)]">
          Not legal advice. Have counsel review before accepting paid customers.
        </p>
      </main>
    </div>
  );
}
