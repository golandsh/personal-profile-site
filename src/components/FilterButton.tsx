import type { ReactElement } from "react";

interface FilterButtonProps {
  readonly label: string;
  readonly count: number;
  readonly selected: boolean;
  readonly onSelect: () => void;
}

export function FilterButton({
  label,
  count,
  selected,
  onSelect,
}: FilterButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`inline-flex min-h-11 items-center gap-2 border px-3.5 text-sm font-medium transition-colors ${
        selected
          ? "border-[var(--accent-ink)] bg-[var(--accent-soft)] text-[var(--accent-ink-strong)]"
          : "border-[var(--surface-hairline)] bg-[var(--surface-panel)] text-[var(--ink-secondary)] hover:border-[var(--accent-ink)]/60 hover:text-[var(--ink-primary)]"
      }`}
    >
      <span>{label}</span>
      <span
        className={`px-1.5 py-0.5 text-xs tabular-nums ${
          selected
            ? "bg-[var(--accent-solid)] font-bold text-[var(--accent-on-solid)]"
            : "bg-[var(--surface-chip)] text-[var(--ink-muted)]"
        }`}
      >
        {count}
      </span>
    </button>
  );
}
