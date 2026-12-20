import type { ReactElement } from "react";

interface FilterStatusProps {
  readonly count: number;
  readonly total: number;
  readonly noun: string;
}

/** Tells screen reader users how many items a filter left on the page. */
export function FilterStatus({
  count,
  total,
  noun,
}: FilterStatusProps): ReactElement {
  return (
    <p role="status" className="sr-only">
      {`Showing ${count} of ${total} ${noun}`}
    </p>
  );
}
