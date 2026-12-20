"use client";

import { ChevronDown } from "lucide-react";
import { type ReactElement, useState } from "react";
import { FilterButton } from "@/components/FilterButton";
import { FilterStatus } from "@/components/FilterStatus";
import { PageSection } from "@/components/PageSection";
import { SectionHeading } from "@/components/SectionHeading";
import { TechList } from "@/components/TechList";
import type { CareerFocus, CareerRole } from "@/types/profile";

type CareerFilter = "all" | CareerFocus;

interface FilterOption {
  readonly id: CareerFilter;
  readonly label: string;
}

const FILTER_OPTIONS: readonly FilterOption[] = [
  { id: "all", label: "All Roles" },
  { id: "leadership", label: "Leadership & Scale" },
  { id: "cloud-payments", label: "Cloud & Payments" },
  { id: "frontend-product", label: "Frontend & Product" },
];

/** Latest roles are shown in full; older ones collapse to a summary. */
const EXPANDED_ROLE_COUNT = 3;

export function filterCareerRoles(
  roles: readonly CareerRole[],
  filter: CareerFilter,
): readonly CareerRole[] {
  if (filter === "all") {
    return roles;
  }
  return roles.filter((role) => role.focusAreas.includes(filter));
}

interface RoleProps {
  readonly entry: CareerRole;
}

function RoleHeader({ entry }: RoleProps): ReactElement {
  return (
    <div className="dossier-card-split">
      <div>
        <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-2xl">
          {entry.company}
        </h3>
        <p className="mt-1 text-base font-medium text-[var(--accent-ink)]">
          {entry.role}
        </p>
      </div>
      <div className="mt-2 flex flex-col gap-0.5 text-sm text-[var(--ink-muted)] sm:mt-0 sm:items-end">
        <span className="font-medium text-[var(--ink-primary)]">
          {entry.period}
        </span>
        <span>{entry.duration}</span>
        <span>{entry.location}</span>
      </div>
    </div>
  );
}

function RoleDetails({ entry }: RoleProps): ReactElement {
  return (
    <>
      <ul className="mt-4 max-w-4xl space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
        {entry.highlights.map((highlight) => (
          <li key={highlight} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 bg-[var(--accent-ink)] sm:mt-2.5"
            />
            <span>{highlight}</span>
          </li>
        ))}
      </ul>

      {entry.technologies.length > 0 ? (
        <div className="mt-5">
          <TechList
            label={`Technologies used at ${entry.company}`}
            items={entry.technologies}
          />
        </div>
      ) : null}
    </>
  );
}

const ROLE_SUMMARY_CLASS =
  "mt-4 block max-w-4xl text-base leading-relaxed text-[var(--ink-primary)]";

function ExpandedRole({ entry }: RoleProps): ReactElement {
  return (
    <article className="dossier-card reveal-on-scroll p-6 sm:p-7">
      <RoleHeader entry={entry} />
      <p className={ROLE_SUMMARY_CLASS}>{entry.summary}</p>
      <RoleDetails entry={entry} />
    </article>
  );
}

function CollapsibleRole({ entry }: RoleProps): ReactElement {
  return (
    <article className="dossier-card reveal-on-scroll">
      <details className="group">
        <summary className="cursor-pointer list-none p-6 group-open:pb-0 sm:p-7 sm:group-open:pb-0 [&::-webkit-details-marker]:hidden">
          <RoleHeader entry={entry} />
          <span className={ROLE_SUMMARY_CLASS}>{entry.summary}</span>
          <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-ink)]">
            <span className="group-open:hidden">Show details</span>
            <span className="hidden group-open:inline">Hide details</span>
            <ChevronDown
              className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform"
              aria-hidden="true"
            />
          </span>
        </summary>
        <div className="px-6 pb-6 sm:px-7 sm:pb-7">
          <RoleDetails entry={entry} />
        </div>
      </details>
    </article>
  );
}

interface CareerTimelineProps {
  readonly roles: readonly CareerRole[];
}

export function CareerTimeline({ roles }: CareerTimelineProps): ReactElement {
  const [activeFilter, setActiveFilter] = useState<CareerFilter>("all");

  const visibleRoles = filterCareerRoles(roles, activeFilter);
  // Based on the full list, so filtering never changes how a role is shown.
  const expandedRoles = new Set(roles.slice(0, EXPANDED_ROLE_COUNT));

  return (
    <PageSection id="career">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <SectionHeading
          title="Experience across the stack."
          subtitle="From .NET enterprise systems and building a team in Kyiv to AWS serverless integrations, agronomy pipelines, and SaaS product & payment ownership."
        />

        <div
          role="group"
          aria-label="Filter career roles by focus area"
          className="mb-10 flex flex-wrap gap-2 md:mb-12"
        >
          {FILTER_OPTIONS.map((option) => (
            <FilterButton
              key={option.id}
              label={option.label}
              count={filterCareerRoles(roles, option.id).length}
              selected={activeFilter === option.id}
              onSelect={() => setActiveFilter(option.id)}
            />
          ))}
        </div>
      </div>

      <FilterStatus
        count={visibleRoles.length}
        total={roles.length}
        noun="roles"
      />

      <ol className="relative space-y-5 before:absolute before:inset-y-2 before:left-[11px] before:hidden before:w-px before:bg-gradient-to-b before:from-[var(--accent-ink)]/60 before:via-[var(--surface-hairline)] before:to-transparent md:pl-10 md:before:block">
        {visibleRoles.map((entry) => (
          <li key={entry.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-10 top-7 hidden h-6 w-6 items-center justify-center border border-[var(--surface-hairline)] bg-[var(--surface-obsidian)] md:flex"
            >
              <span className="h-2 w-2 bg-[var(--accent-ink)]" />
            </span>

            {expandedRoles.has(entry) ? (
              <ExpandedRole entry={entry} />
            ) : (
              <CollapsibleRole entry={entry} />
            )}
          </li>
        ))}
      </ol>
    </PageSection>
  );
}
