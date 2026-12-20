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
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
        This page didn&apos;t load
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        Something went wrong while loading this page. Try again, or go back to
        the home page.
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
          <span>Back to home</span>
        </Link>
      </div>
    </section>
  );
}
