import type { ReactElement } from "react";

interface SectionHeadingProps {
  readonly title: string;
  readonly subtitle?: string;
}

export function SectionHeading({
  title,
  subtitle,
}: SectionHeadingProps): ReactElement {
  return (
    <div className="mb-10 flex flex-col gap-3 md:mb-12">
      <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-balance text-[var(--ink-primary)] sm:text-4xl">
        {title}
      </h2>
      {subtitle ? (
        <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
