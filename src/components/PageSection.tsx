import type { ReactElement, ReactNode } from "react";

interface PageSectionProps {
  readonly id: string;
  readonly children: ReactNode;
}

/** Full-width home page section with the shared divider, spacing, and content width. */
export function PageSection({ id, children }: PageSectionProps): ReactElement {
  return (
    <section
      id={id}
      className="border-b border-[var(--surface-hairline)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  );
}
