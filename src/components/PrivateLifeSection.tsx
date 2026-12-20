import { Camera, Compass, type LucideIcon } from "lucide-react";
import type { ReactElement } from "react";

interface PlaceholderCard {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly status: string;
}

const PLACEHOLDER_CARDS: readonly PlaceholderCard[] = [
  {
    icon: Compass,
    label: "Hobbies & Interests",
    title: "Hobbies Section Under Construction",
    description:
      "This space is currently under construction. Soon it will share the hobbies, side interests, and activities I enjoy outside of software engineering.",
    status: "Status: Under construction — content will be added soon.",
  },
  {
    icon: Camera,
    label: "Life & Photos",
    title: "Photo Gallery Under Construction",
    description:
      "Personal photos and snapshots from everyday life are currently being curated and will be published here soon.",
    status: "Status: Under construction — photos will be added soon.",
  },
];

export function PrivateLifeSection(): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {PLACEHOLDER_CARDS.map(
        ({ icon: Icon, label, title, description, status }) => (
          <article
            key={label}
            className="dossier-card corner-accent flex flex-col justify-between p-6 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--surface-hairline)] pb-4">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent-ink)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <span className="border border-[var(--surface-hairline)] bg-[var(--surface-panel)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Under Construction
                </span>
              </div>

              <h2 className="mt-5 font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                {title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {description}
              </p>
            </div>

            <footer className="mt-6 border-t border-[var(--surface-hairline)] pt-4 font-mono text-xs text-[var(--ink-muted)]">
              {status}
            </footer>
          </article>
        ),
      )}
    </div>
  );
}
