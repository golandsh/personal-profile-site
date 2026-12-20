import Link from "next/link";
import type { ReactElement } from "react";
import { PROFILE } from "@/data/profile";

const LINK_CLASS = "inline-flex min-h-11 items-center transition-colors hover:text-[var(--accent-ink)]";

const PAGE_LINKS = [
  { label: "About", href: "/#about" },
  { label: "Career", href: "/#career" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Private Life", href: "/private-life" },
] as const;

const SOCIAL_LINKS = [
  { label: "GitHub", href: PROFILE.githubUrl },
  { label: "LinkedIn", href: PROFILE.linkedinUrl },
] as const;

export function SiteFooter(): ReactElement {
  return (
    <footer className="border-t border-[var(--surface-hairline)] bg-[var(--surface-footer)] pt-10 pb-24">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-[var(--accent-ink)]">
              {PROFILE.monogram}
            </span>
            <span className="font-display text-sm font-semibold text-[var(--ink-primary)]">
              {PROFILE.name}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            © 2026 {PROFILE.name} · {PROFILE.location}
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--ink-muted)]">
            {PAGE_LINKS.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className={LINK_CLASS}>
                  {label}
                </Link>
              </li>
            ))}
            {SOCIAL_LINKS.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK_CLASS}
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${PROFILE.email}`} className={LINK_CLASS}>
                Email
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
