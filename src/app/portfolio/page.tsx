import type { Metadata } from "next";
import type { ReactElement } from "react";
import { BackToProfileLink } from "@/components/BackToProfileLink";
import { PortfolioArchive } from "@/components/PortfolioArchive";
import { PORTFOLIO_PROJECTS } from "@/data/portfolio";
import { PROFILE } from "@/data/profile";

export const metadata: Metadata = {
  title: "Portfolio",
  alternates: { canonical: "/portfolio" },
  description:
    "Projects by Shlomi Goland: visual editor engines, Recurly payment platforms, AWS serverless systems, and AI agents, with the decisions behind each one.",
};

export default function PortfolioPage(): ReactElement {
  return (
    <div className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <BackToProfileLink />

        <header className="mb-12 border-b border-[var(--surface-hairline)] pb-10">
          <h1 className="font-display text-4xl font-bold tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl">
            Portfolio
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            Projects built across my engineering career—including AI voice and
            LangChain agents, email signature testing and rule engines, agronomy
            tools, toll-road integrations, and legacy system simplifications.
          </p>
        </header>

        <PortfolioArchive projects={PORTFOLIO_PROJECTS} />

        <aside
          aria-label="Contact about these projects"
          className="dossier-card mt-12 p-6 sm:p-8"
        >
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                Want to walk through any of these?
              </h2>
              <p className="mt-1.5 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
                I&apos;m happy to talk through the architecture and decisions
                behind these projects.
              </p>
            </div>
            <a
              href={`mailto:${PROFILE.email}`}
              className="inline-flex min-h-12 shrink-0 items-center bg-[var(--accent-solid)] px-6 text-sm font-bold text-[var(--accent-on-solid)] transition-colors hover:bg-[var(--accent-solid-hover)]"
            >
              Email me
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
