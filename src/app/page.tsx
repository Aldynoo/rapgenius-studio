import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-deep)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--bg-panel)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="panel-title text-[var(--amber)]">RapGenius AI Studio</div>
          <nav className="flex flex-wrap items-center gap-3 text-sm text-[var(--ink-muted)]">
            <Link href="/pricing">Pricing</Link>
            <Link href="/privacy">Privacy</Link>
            <Link
              href="/app"
              className="rounded-lg bg-[var(--amber)] px-3 py-1.5 font-medium text-[var(--primary-foreground)]"
            >
              Open studio
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-[var(--line)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 15% 0%, rgba(240,162,2,0.2), transparent 45%), radial-gradient(ellipse at 90% 80%, rgba(61,187,255,0.12), transparent 40%)",
            }}
          />
          <div className="relative mx-auto max-w-5xl px-4 py-16 sm:py-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--amber)]">
              Local-first rap studio
            </p>
            <h1 className="panel-title mt-3 max-w-3xl text-4xl leading-tight sm:text-5xl md:text-6xl">
              Write better. Find your flow. Record your sound.
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
              Your creative workspace for structuring bars, reading the pocket,
              and recording vocals — on your device. Start free. Unlock Pro when
              you need multitrack, real comps, flow heatmaps, and vocal FX.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/app"
                className="rounded-lg bg-[var(--amber)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)]"
              >
                Create without limits
              </Link>
              <Link
                href="/pricing"
                className="rounded-lg border border-[var(--line)] px-5 py-2.5 text-sm font-medium text-[var(--ink)]"
              >
                See Free vs Pro
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-4 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Lyric Studio", "Pack bars, flags, breaths, rhyme color"],
            ["Beat Analyzer", "Onset BPM + grid from your instrumental"],
            ["Recording", "Count-in, takes, WAV/MP3 Save as"],
            ["Pro tools", "Multitrack, comps, heatmap, FX, .rgs backup"],
          ].map(([t, b]) => (
            <div key={t} className="panel p-4">
              <div className="panel-title text-base">{t}</div>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{b}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-[var(--line)] py-6 text-center text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-4 px-4">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/copyright">Copyright</Link>
          <Link href="/licenses">Licenses</Link>
          <Link href="/refunds">Refunds</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
      </footer>
    </div>
  );
}
