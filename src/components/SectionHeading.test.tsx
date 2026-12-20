import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionHeading } from "@/components/SectionHeading";

describe("SectionHeading", () => {
  it("renders a plain heading and subtitle without decorative codes", () => {
    const { container } = render(
      <SectionHeading title="Career" subtitle="Where I have worked" />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Career" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Where I have worked")).toBeInTheDocument();
    expect(container).not.toHaveTextContent("//");
  });
});
