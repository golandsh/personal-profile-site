import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getActiveSectionId,
  useActiveSection,
  type SectionBounds,
} from "@/lib/use-active-section";

const SECTIONS: readonly SectionBounds[] = [
  { id: "about", top: -600, bottom: 200 },
  { id: "career", top: 200, bottom: 900 },
  { id: "contact", top: 1100, bottom: 1400 },
];

describe("getActiveSectionId", () => {
  it("picks the section crossing the middle of the viewport", () => {
    expect(getActiveSectionId(SECTIONS, 800, false)).toBe("career");
    expect(getActiveSectionId(SECTIONS, 300, false)).toBe("about");
  });

  it("returns null between tracked sections", () => {
    expect(getActiveSectionId(SECTIONS, 2000, false)).toBeNull();
  });

  it("picks the last section at the bottom of the page, even when it is short", () => {
    expect(getActiveSectionId(SECTIONS, 800, true)).toBe("contact");
  });

  it("returns null without sections", () => {
    expect(getActiveSectionId([], 800, true)).toBeNull();
  });
});

describe("useActiveSection", () => {
  const IDS: readonly string[] = ["about", "contact"];
  let aboutTop = 0;
  let frames: Map<number, FrameRequestCallback>;
  let nextFrameId = 1;

  function mockPage(scrollY: number, scrollHeight: number): void {
    vi.spyOn(window, "scrollY", "get").mockReturnValue(scrollY);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      value: scrollHeight,
      configurable: true,
    });
  }

  function runFrames(): void {
    const pending = [...frames.values()];
    frames.clear();
    act(() => {
      for (const callback of pending) {
        callback(0);
      }
    });
  }

  beforeEach(() => {
    aboutTop = 0;
    frames = new Map();
    nextFrameId = 1;
    vi.stubGlobal("innerHeight", 800);
    mockPage(0, 5000);
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      const id = nextFrameId++;
      frames.set(id, callback);
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      frames.delete(id);
    });

    // "about" is 1000px tall and directly followed by a 300px "contact".
    for (const id of IDS) {
      const section = document.createElement("section");
      section.id = id;
      section.getBoundingClientRect = (): DOMRect =>
        id === "about"
          ? new DOMRect(0, aboutTop, 1000, 1000)
          : new DOMRect(0, aboutTop + 1000, 1000, 300);
      document.body.append(section);
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, "scrollHeight");
    document.body.replaceChildren();
  });

  it.each(["scroll", "resize"])("follows repeated %s events", (eventName) => {
    const { result } = renderHook(() => useActiveSection(IDS, true));
    expect(result.current).toBe("about");

    aboutTop = -700;
    window.dispatchEvent(new Event(eventName));
    runFrames();
    expect(result.current).toBe("contact");

    aboutTop = 0;
    window.dispatchEvent(new Event(eventName));
    runFrames();
    expect(result.current).toBe("about");
  });

  it("picks the last section at the page bottom, but not on a page that never scrolls", () => {
    mockPage(4200, 5000);
    const scrolled = renderHook(() => useActiveSection(IDS, true));
    expect(scrolled.result.current).toBe("contact");
    scrolled.unmount();

    mockPage(0, 800);
    const unscrollable = renderHook(() => useActiveSection(IDS, true));
    expect(unscrollable.result.current).toBe("about");
  });

  it("stops listening and cancels pending work when disabled or unmounted", () => {
    const { rerender, result, unmount } = renderHook(
      ({ enabled }) => useActiveSection(IDS, enabled),
      { initialProps: { enabled: true } },
    );

    window.dispatchEvent(new Event("scroll"));
    expect(frames.size).toBe(1);
    rerender({ enabled: false });
    expect(frames.size).toBe(0);
    expect(result.current).toBeNull();
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    expect(frames.size).toBe(0);

    rerender({ enabled: true });
    window.dispatchEvent(new Event("scroll"));
    expect(frames.size).toBe(1);
    unmount();
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    expect(frames.size).toBe(0);
  });
});
