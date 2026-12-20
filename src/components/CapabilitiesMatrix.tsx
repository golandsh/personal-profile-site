import type { ReactElement } from "react";
import { PageSection } from "@/components/PageSection";
import { SectionHeading } from "@/components/SectionHeading";
import { PROFILE } from "@/data/profile";

export function CapabilitiesMatrix(): ReactElement {
  return (
    <PageSection id="capabilities">
      <SectionHeading
        title="Full-spectrum engineering stack."
        subtitle="Spanning TypeScript & Java/C# backends, payment & CRM integrations, AWS/GCP cloud services, and practical AI tooling."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROFILE.capabilities.map((group) => (
          <article
            key={group.id}
            className="dossier-card reveal-on-scroll flex flex-col p-6"
          >
            <header className="border-b border-[var(--surface-hairline)] pb-4">
              <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                {group.title}
              </h3>
            </header>

            <ul className="mt-4 space-y-2.5 text-sm text-[var(--ink-secondary)]">
              {group.items.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-1 w-2.5 shrink-0 bg-[var(--accent-ink)]/70"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </PageSection>
  );
}
