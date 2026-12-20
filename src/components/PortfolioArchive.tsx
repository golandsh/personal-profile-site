"use client";

import { type ReactElement, useState } from "react";
import { FilterButton } from "@/components/FilterButton";
import { FilterStatus } from "@/components/FilterStatus";
import { PortfolioCard } from "@/components/PortfolioCard";
import type { PortfolioDomain, PortfolioProject } from "@/types/profile";

type PortfolioFilter = "All" | PortfolioDomain;

const DOMAIN_FILTERS: readonly PortfolioFilter[] = [
  "All",
  "Architecture",
  "Payments",
  "Cloud & Serverless",
  "AI Workflows",
];

export function filterPortfolioProjects(
  projects: readonly PortfolioProject[],
  filter: PortfolioFilter,
): readonly PortfolioProject[] {
  if (filter === "All") {
    return projects;
  }
  return projects.filter((project) => project.domain === filter);
}

interface PortfolioArchiveProps {
  readonly projects: readonly PortfolioProject[];
}

export function PortfolioArchive({
  projects,
}: PortfolioArchiveProps): ReactElement {
  const [selectedDomain, setSelectedDomain] = useState<PortfolioFilter>("All");

  const filteredProjects = filterPortfolioProjects(projects, selectedDomain);

  return (
    <section>
      <h2 className="visually-hidden">Projects</h2>
      <div
        role="group"
        aria-label="Filter portfolio items by domain"
        className="mb-8 flex flex-wrap gap-2"
      >
        {DOMAIN_FILTERS.map((domain) => (
          <FilterButton
            key={domain}
            label={domain}
            count={filterPortfolioProjects(projects, domain).length}
            selected={selectedDomain === domain}
            onSelect={() => setSelectedDomain(domain)}
          />
        ))}
      </div>

      <FilterStatus
        count={filteredProjects.length}
        total={projects.length}
        noun="projects"
      />

      {filteredProjects.length === 0 ? (
        <div className="border border-[var(--surface-hairline)] bg-[var(--surface-panel)] p-8 text-center text-sm text-[var(--ink-muted)]">
          No portfolio items in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <PortfolioCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}
