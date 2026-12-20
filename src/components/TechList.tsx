import type { ReactElement } from "react";

interface TechListProps {
  readonly label: string;
  readonly items: readonly string[];
}

export function TechList({ label, items }: TechListProps): ReactElement {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="border border-[var(--surface-hairline)] bg-[var(--surface-panel)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
