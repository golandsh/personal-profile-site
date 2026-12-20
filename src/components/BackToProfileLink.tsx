import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

export function BackToProfileLink(): ReactElement {
  return (
    <div className="mb-8">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to profile</span>
      </Link>
    </div>
  );
}
