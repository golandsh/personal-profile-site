import { MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactElement } from "react";
import { OpenDigitalTwinButton } from "@/components/OpenDigitalTwinButton";
import { PROFILE } from "@/data/profile";

export function HeroSection(): ReactElement {
  return (
    <section className="border-b border-[var(--surface-hairline)] py-12 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="mb-5 inline-flex items-center gap-2.5 text-sm font-medium text-[var(--ink-secondary)]">
            <span className="status-dot shrink-0" aria-hidden="true" />
            <span>{PROFILE.availabilityStatus}</span>
          </p>

          <h1 className="font-display text-5xl font-bold leading-[1.04] tracking-[-0.04em] text-[var(--ink-primary)] sm:text-6xl lg:text-[4.15rem]">
            {PROFILE.name}
          </h1>
          <p className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-balance text-[var(--ink-primary)] sm:text-2xl">
            {PROFILE.title}
          </p>
          <p className="mt-2 font-display text-lg font-medium tracking-[-0.015em] text-balance text-[var(--accent-ink)] sm:text-xl">
            {PROFILE.tagline}
          </p>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            {PROFILE.heroLead}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/portfolio"
              className="inline-flex min-h-12 items-center bg-[var(--accent-solid)] px-6 text-sm font-bold text-[var(--accent-on-solid)] transition-colors hover:bg-[var(--accent-solid-hover)]"
            >
              View my work
            </Link>
            <Link
              href="/#contact"
              className="inline-flex min-h-12 items-center border border-[var(--accent-ink)]/60 bg-[var(--surface-chip)] px-6 text-sm font-bold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
            >
              Get in touch
            </Link>
            <OpenDigitalTwinButton />
          </div>
        </div>

        <aside
          aria-label="Profile summary"
          className="dossier-card corner-accent lg:col-span-5"
        >
          <div className="flex items-end gap-5 p-5">
            <Image
              src={PROFILE.portraitPath}
              alt={PROFILE.name}
              width={448}
              height={448}
              sizes="(min-width: 1024px) 224px, 160px"
              priority
              className="h-40 w-40 shrink-0 bg-[var(--surface-panel)] object-cover object-[50%_60%] lg:h-56 lg:w-56"
            />
            <div className="min-w-0 space-y-2 text-sm text-[var(--ink-secondary)]">
              <p className="flex items-start gap-1.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ink)]"
                  aria-hidden="true"
                />
                {PROFILE.location}
              </p>
              <p>Speaks {PROFILE.languages.join(", ")}</p>
            </div>
          </div>

          <dl className="divide-y divide-[var(--surface-hairline)] border-t border-[var(--surface-hairline)]">
            {PROFILE.metrics.map((metric) => (
              <div
                key={metric.id}
                className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 px-5 py-4"
              >
                <dt className="col-start-2 row-start-1 text-sm font-semibold text-[var(--ink-primary)]">
                  {metric.label}
                  <span className="mt-0.5 block text-xs font-normal leading-relaxed text-[var(--ink-muted)]">
                    {metric.detail}
                  </span>
                </dt>
                <dd className="col-start-1 row-start-1 font-display text-xl font-bold tracking-[-0.02em] whitespace-nowrap text-[var(--accent-ink)]">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </section>
  );
}
