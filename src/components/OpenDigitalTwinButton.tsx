"use client";

import { Sparkles } from "lucide-react";
import type { ReactElement } from "react";
import { useDigitalTwinAvailability } from "@/lib/digital-twin-availability";

export const OPEN_DIGITAL_TWIN_EVENT = "open-digital-twin";

export function dispatchOpenDigitalTwin(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_DIGITAL_TWIN_EVENT));
  }
}

export interface OpenDigitalTwinButtonProps {
  readonly label?: string;
}

export function OpenDigitalTwinButton({
  label = "Ask My Digital Twin",
}: OpenDigitalTwinButtonProps): ReactElement | null {
  const available = useDigitalTwinAvailability();

  if (!available) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={dispatchOpenDigitalTwin}
      className="inline-flex min-h-12 items-center gap-2 px-3 text-sm font-semibold text-[var(--accent-ink)] underline-offset-4 transition-colors hover:text-[var(--accent-ink-strong)] hover:underline"
    >
      <Sparkles className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
