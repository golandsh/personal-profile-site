import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

export function BackToProfileLink(): ReactElement {
  return (
    <div className="mb-8">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Profile</span>
      </Link>
    </div>
  );
}
