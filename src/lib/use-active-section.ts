import { useEffect, useState } from "react";

export interface SectionBounds {
  readonly id: string;
  /** Edges relative to the viewport, as in `getBoundingClientRect`. */
  readonly top: number;
  readonly bottom: number;
}

/**
 * Picks the section crossing the middle of the viewport. At the bottom of the
 * page it picks the last one, because a short final section may never reach
 * the middle on a tall screen.
 */
export function getActiveSectionId(
  sections: readonly SectionBounds[],
  viewportHeight: number,
  atPageBottom: boolean,
): string | null {
  if (atPageBottom) {
    return sections.at(-1)?.id ?? null;
  }
  const middle = viewportHeight / 2;
  return (
    sections.find(({ top, bottom }) => top <= middle && bottom > middle)?.id ??
    null
  );
}

function measureActiveSection(ids: readonly string[]): string | null {
  const sections = ids.flatMap((id): SectionBounds[] => {
    const element = document.getElementById(id);
    if (!element) {
      return [];
    }
    const { top, bottom } = element.getBoundingClientRect();
    return [{ id, top, bottom }];
  });
  const atPageBottom =
    window.scrollY > 0 &&
    window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 2;
  return getActiveSectionId(sections, window.innerHeight, atPageBottom);
}

/** `ids` must be a stable reference, in page order. */
export function useActiveSection(
  ids: readonly string[],
  enabled: boolean,
): string | null {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let frame: number | null = null;
    const update = (): void => {
      frame = null;
      setActiveId(measureActiveSection(ids));
    };
    const scheduleUpdate = (): void => {
      frame ??= window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
      }
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [ids, enabled]);

  return enabled ? activeId : null;
}
