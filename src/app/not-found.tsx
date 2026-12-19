import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

export default function NotFound(): ReactElement {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-start justify-center px-5 py-28 sm:px-8">
      <span className="border border-[var(--accent-ink)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink-strong)]">
        ERROR 404 // ROUTE NOT FOUND
      </span>
      <h1 className="mt-5 font-display text-4xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
        This coordinate doesn&apos;t exist.
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        The page you requested has moved or isn&apos;t published yet. Return to
        the main profile or inspect the portfolio archive.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center gap-2 bg-[var(--accent-solid)] px-5 text-sm font-bold text-[var(--accent-on-solid)] transition-colors hover:bg-[var(--accent-solid-hover)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return Home</span>
        </Link>
        <Link
          href="/portfolio"
          className="inline-flex min-h-12 items-center border border-[var(--surface-hairline)] bg-[var(--surface-chip)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
        >
          <span>Portfolio Archive</span>
        </Link>
      </div>
    </section>
  );
}
