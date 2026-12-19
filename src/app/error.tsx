"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { type ReactElement, useEffect } from "react";

interface ErrorBoundaryProps {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}

export default function ErrorPage({
  error,
  reset,
}: ErrorBoundaryProps): ReactElement {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex max-w-3xl flex-col items-start justify-center px-5 py-28 sm:px-8">
      <span className="border border-[var(--accent-ink)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink-strong)]">
        RUNTIME RECOVERY // UNEXPECTED FAULT
      </span>
      <h1 className="mt-5 font-display text-4xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
        Something interrupted rendering.
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        An unexpected error occurred while loading this view. You can retry the
        view safely or return to the main profile.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center gap-2 bg-[var(--accent-solid)] px-5 text-sm font-bold text-[var(--accent-on-solid)] transition-colors hover:bg-[var(--accent-solid-hover)]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </button>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center border border-[var(--surface-hairline)] bg-[var(--surface-chip)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
        >
          <span>Return Home</span>
        </Link>
      </div>
    </section>
  );
}
