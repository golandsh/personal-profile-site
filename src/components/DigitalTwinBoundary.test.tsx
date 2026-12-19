import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DigitalTwinBoundary } from "@/components/DigitalTwinBoundary";
import { OpenDigitalTwinButton } from "@/components/OpenDigitalTwinButton";
import { setDigitalTwinAvailability } from "@/lib/digital-twin-availability";

function CrashingWidget(): ReactElement {
  throw new Error("Widget crashed");
}

describe("DigitalTwinBoundary", () => {
  beforeEach(() => {
    setDigitalTwinAvailability(true);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("hides a crashed widget and its open buttons while keeping the page", () => {
    render(
      <>
        <p>Profile content</p>
        <OpenDigitalTwinButton />
        <DigitalTwinBoundary>
          <CrashingWidget />
        </DigitalTwinBoundary>
      </>,
    );

    expect(screen.getByText("Profile content")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
