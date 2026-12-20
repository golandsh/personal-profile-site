"use client";

import { ArrowUpRight, X } from "lucide-react";
import { type MouseEvent, type ReactElement, useId, useRef } from "react";
import { TechList } from "@/components/TechList";
import { isExternalHttpUrl } from "@/lib/safe-url";
import type { PortfolioProject } from "@/types/profile";

interface PortfolioCardProps {
  readonly project: PortfolioProject;
}

const ACTION_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 px-4 text-sm font-semibold transition-colors";
const PRIMARY_ACTION_CLASS = `${ACTION_CLASS} bg-[var(--accent-solid)] text-[var(--accent-on-solid)] hover:bg-[var(--accent-solid-hover)]`;
const SECONDARY_ACTION_CLASS = `${ACTION_CLASS} border border-[var(--accent-ink)]/45 bg-[var(--surface-chip)] text-[var(--ink-primary)] hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]`;

interface ProjectLinkProps {
  readonly href: string | undefined;
  readonly label: string;
  readonly projectTitle: string;
  readonly className: string;
}

/** Renders nothing unless the URL is a safe external one. */
function ProjectLink({
  href,
  label,
  projectTitle,
  className,
}: ProjectLinkProps): ReactElement | null {
  if (!href || !isExternalHttpUrl(href)) {
    return null;
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <span>
        {label}
        <span className="sr-only"> for {projectTitle}</span>
      </span>
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

function ProjectLinks({ project }: PortfolioCardProps): ReactElement | null {
  if (project.status !== "live") {
    return null;
  }
  return (
    <>
      <ProjectLink
        href={project.liveUrl}
        label="Open live site"
        projectTitle={project.title}
        className={PRIMARY_ACTION_CLASS}
      />
      <ProjectLink
        href={project.repoUrl}
        label="View source"
        projectTitle={project.title}
        className={SECONDARY_ACTION_CLASS}
      />
    </>
  );
}

export function PortfolioCard({ project }: PortfolioCardProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogTitleId = useId();

  const openBrief = (): void => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute("open", "");
    }
  };

  const closeBrief = (): void => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>): void => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      return;
    }
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (clickedOutside || (rect.width === 0 && rect.height === 0)) {
      closeBrief();
    }
  };

  return (
    <article className="dossier-card reveal-on-scroll flex flex-col justify-between p-6 sm:p-7">
      <div>
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-[var(--ink-muted)]">
            {project.organization}, {project.year}
          </p>
          {project.status === "live" ? (
            <span className="border border-[var(--accent-volt)]/50 bg-[var(--accent-volt-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-volt)]">
              Live
            </span>
          ) : null}
        </div>
        <h3 className="mt-1.5 font-display text-xl font-bold tracking-[-0.02em] text-balance text-[var(--ink-primary)]">
          {project.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
          {project.summary}
        </p>

        <p className="mt-4 border-l-2 border-[var(--accent-ink)]/60 pl-4 text-sm leading-relaxed text-[var(--ink-primary)]">
          <strong className="font-semibold">Outcome:</strong> {project.impact}
        </p>

        <div className="mt-5">
          <TechList label={`Stack for ${project.title}`} items={project.stack} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <ProjectLinks project={project} />
        <button
          type="button"
          onClick={openBrief}
          className={SECONDARY_ACTION_CLASS}
        >
          <span>
            Read the brief
            <span className="sr-only"> for {project.title}</span>
          </span>
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClick={handleBackdropClick}
        className="brief-dialog"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--surface-hairline)] px-6 py-5">
          <div>
            <h2
              id={dialogTitleId}
              className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)]"
            >
              {project.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {project.organization}, {project.year}
            </p>
          </div>

          <button
            type="button"
            onClick={closeBrief}
            aria-label={`Close ${project.title} brief`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--surface-hairline)] bg-[var(--surface-chip)] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            {project.summary}
          </p>

          <div>
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              Key details
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {project.architectureHighlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 bg-[var(--accent-ink)] sm:mt-2.5"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="border-l-2 border-[var(--accent-ink)] pl-4 text-sm leading-relaxed text-[var(--ink-primary)] sm:text-base">
            <strong className="font-semibold">Outcome:</strong> {project.impact}
          </p>

          {project.status === "live" ? (
            <div className="flex flex-wrap gap-3 border-t border-[var(--surface-hairline)] pt-5">
              <ProjectLinks project={project} />
            </div>
          ) : null}
        </div>
      </dialog>
    </article>
  );
}
