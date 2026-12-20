"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactElement, useEffect, useId, useRef, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useActiveSection } from "@/lib/use-active-section";

interface NavItem {
  readonly label: string;
  readonly href: string;
  /** Home page section this link scrolls to, used to highlight it. */
  readonly sectionId?: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "About", href: "/#about", sectionId: "about" },
  { label: "Career", href: "/#career", sectionId: "career" },
  { label: "Stack", href: "/#capabilities", sectionId: "capabilities" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "Contact", href: "/#contact", sectionId: "contact" },
];

const SECTION_IDS: readonly string[] = NAV_ITEMS.flatMap(({ sectionId }) =>
  sectionId ? [sectionId] : [],
);

function getAriaCurrent(
  item: NavItem,
  pathname: string,
  activeSection: string | null,
): "page" | "location" | undefined {
  if (item.href === pathname) {
    return "page";
  }
  return item.sectionId !== undefined && item.sectionId === activeSection
    ? "location"
    : undefined;
}

export interface SiteHeaderProps {
  readonly monogram: string;
  readonly name: string;
}

export function SiteHeader({
  monogram,
  name,
}: SiteHeaderProps): ReactElement {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const activeSection = useActiveSection(SECTION_IDS, pathname === "/");
  const mobileMenuId = useId();
  const headerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent): void => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      ) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-[var(--surface-hairline)] bg-[var(--surface-header)] backdrop-blur-md"
    >
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          aria-current={pathname === "/" ? "page" : undefined}
          className="group inline-flex min-h-11 shrink-0 items-center gap-2.5 text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-ink)]"
        >
          <span className="inline-flex h-9 w-11 items-center justify-center border border-[var(--accent-ink)]/50 bg-[var(--accent-soft)] font-mono text-sm font-semibold tracking-wider text-[var(--accent-ink-strong)] transition-colors">
            {monogram}
          </span>
          <span className="font-display text-base font-semibold tracking-[-0.02em]">
            {name}
          </span>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const current = getAriaCurrent(item, pathname, activeSection);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current}
                      className={`inline-flex min-h-11 items-center border-y-2 border-t-transparent px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                        current
                          ? "border-[var(--accent-ink)] text-[var(--accent-ink)]"
                          : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--surface-hairline)] bg-[var(--surface-chip)] px-3 text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuId}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="ml-2 text-sm font-medium">
              {mobileMenuOpen ? "Close" : "Menu"}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          id={mobileMenuId}
          aria-label="Mobile"
          className="border-t border-[var(--surface-hairline)] bg-[var(--surface-slate)] px-5 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const current = getAriaCurrent(item, pathname, activeSection);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center border-l-2 px-3 py-2 text-sm font-medium transition-colors ${
                      current
                        ? "border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink-strong)]"
                        : "border-transparent text-[var(--ink-secondary)] hover:border-[var(--surface-hairline)] hover:bg-[var(--surface-panel)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
