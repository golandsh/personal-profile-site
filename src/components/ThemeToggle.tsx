"use client";

import { Moon, Sun } from "lucide-react";
import { type ReactElement, useEffect, useState } from "react";

type ColorScheme = "light" | "dark";
type ColorSchemeOverride = ColorScheme | null;

const STORAGE_KEY = "color-scheme";

function readStoredScheme(): ColorSchemeOverride {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function getDarkSchemeQuery(): MediaQueryList | null {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
}

function getSystemScheme(): ColorScheme {
  return getDarkSchemeQuery()?.matches === false ? "light" : "dark";
}

function getOppositeScheme(scheme: ColorScheme): ColorScheme {
  return scheme === "dark" ? "light" : "dark";
}

function applyMetaColorScheme(override: ColorSchemeOverride): void {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = override ?? "light dark";
  }
}

export function ThemeToggle(): ReactElement {
  const [override, setOverride] = useState<ColorSchemeOverride>(null);
  const [systemScheme, setSystemScheme] = useState<ColorScheme>("dark");

  useEffect(() => {
    const syncStoredScheme = (): void => {
      const stored = readStoredScheme();
      setOverride(stored);
      applyMetaColorScheme(stored);
    };
    const syncSystemScheme = (): void => {
      setSystemScheme(getSystemScheme());
    };
    const handleStorage = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY) {
        syncStoredScheme();
      }
    };

    syncStoredScheme();
    syncSystemScheme();

    const darkSchemeQuery = getDarkSchemeQuery();
    darkSchemeQuery?.addEventListener("change", syncSystemScheme);
    window.addEventListener("storage", handleStorage);
    return () => {
      darkSchemeQuery?.removeEventListener("change", syncSystemScheme);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const handleToggle = (): void => {
    const currentSystemScheme = getSystemScheme();
    const nextScheme = getOppositeScheme(
      readStoredScheme() ?? currentSystemScheme,
    );
    const nextOverride =
      nextScheme === currentSystemScheme ? null : nextScheme;

    try {
      if (nextOverride === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, nextOverride);
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }

    setOverride(nextOverride);
    applyMetaColorScheme(nextOverride);
  };

  const label = `Switch to ${getOppositeScheme(override ?? systemScheme)} mode`;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--surface-hairline)] bg-[var(--surface-chip)] px-2.5 text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
    >
      <Sun className="theme-icon-sun h-4 w-4" aria-hidden="true" />
      <Moon className="theme-icon-moon h-4 w-4" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </button>
  );
}
