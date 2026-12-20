import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  CareerTimeline,
  filterCareerRoles,
} from "@/components/CareerTimeline";
import { PROFILE } from "@/data/profile";
import type { CareerRole } from "@/types/profile";

function createMockCareerRole(
  overrides: Partial<CareerRole> = {},
): CareerRole {
  return {
    id: "mock-role",
    company: "Acme Systems",
    role: "Principal Engineer",
    period: "Jan 2024 — Present",
    duration: "2 yrs",
    location: "Tel Aviv, Israel",
    focusAreas: ["cloud-payments"],
    summary: "Owned distributed billing infrastructure.",
    highlights: ["Shipped zero-downtime payment migration."],
    technologies: ["TypeScript", "AWS"],
    ...overrides,
  };
}

describe("CareerTimeline", () => {
  it("filters roles accurately across all focus categories", () => {
    expect(filterCareerRoles(PROFILE.career, "all")).toHaveLength(7);

    expect(
      filterCareerRoles(PROFILE.career, "leadership").map((r) => r.company),
    ).toEqual(["WiseStamp", "Taldor", "Pilat Media"]);

    expect(
      filterCareerRoles(PROFILE.career, "cloud-payments").map((r) => r.company),
    ).toEqual([
      "WiseStamp",
      "Agmatix",
      "Pango Pay & Go",
      "Taldor",
      "Pilat Media",
      "Advantech",
    ]);

    expect(
      filterCareerRoles(PROFILE.career, "frontend-product").map((r) => r.company),
    ).toEqual(["WiseStamp", "Agmatix", "Pango Pay & Go", "Advantech", "Team"]);
  });

  it("filters interactively, toggles aria-pressed states, and restores All Roles", async () => {
    const user = userEvent.setup();
    render(<CareerTimeline roles={PROFILE.career} />);

    const allButton = screen.getByRole("button", { name: /All Roles\s*7/i });
    const leadershipButton = screen.getByRole("button", {
      name: /Leadership & Scale\s*3/i,
    });
    const cloudButton = screen.getByRole("button", {
      name: /Cloud & Payments\s*6/i,
    });

    expect(allButton).toHaveAttribute("aria-pressed", "true");
    expect(leadershipButton).toHaveAttribute("aria-pressed", "false");

    await user.click(leadershipButton);
    expect(allButton).toHaveAttribute("aria-pressed", "false");
    expect(leadershipButton).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("heading", { level: 3, name: "Pilat Media" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 3, name: "Team" }),
    ).not.toBeInTheDocument();

    await user.click(cloudButton);
    expect(cloudButton).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("heading", { level: 3, name: "Pango Pay & Go" }),
    ).toBeInTheDocument();

    await user.click(allButton);
    expect(allButton).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("heading", { level: 3, name: "Team" }),
    ).toBeInTheDocument();
  });

  it("collapses roles after the first three into summaries", () => {
    const { container } = render(<CareerTimeline roles={PROFILE.career} />);

    const collapsed = Array.from(container.querySelectorAll("details"));
    expect(collapsed).toHaveLength(4);
    expect(collapsed.every((element) => !element.open)).toBe(true);

    for (const role of PROFILE.career) {
      const heading = screen.getByRole("heading", {
        level: 3,
        name: role.company,
      });
      const summary = heading.closest("summary");
      if (PROFILE.career.indexOf(role) < 3) {
        expect(summary).toBeNull();
        continue;
      }
      if (!summary) {
        throw new Error(`Expected ${role.company} to be in a summary`);
      }
      expect(within(summary).getByText(role.role)).toBeInTheDocument();
      expect(within(summary).getByText(role.period)).toBeInTheDocument();
      expect(within(summary).getByText(role.summary)).toBeInTheDocument();
      expect(
        within(summary).queryByText(role.highlights[0] ?? ""),
      ).not.toBeInTheDocument();
    }
  });

  it("includes every role's highlights and technologies", () => {
    render(<CareerTimeline roles={PROFILE.career} />);

    for (const role of PROFILE.career) {
      const article = screen
        .getByRole("heading", { level: 3, name: role.company })
        .closest("article");
      if (!article) {
        throw new Error(`Expected an article for ${role.company}`);
      }
      for (const highlight of role.highlights) {
        expect(within(article).getByText(highlight)).toBeInTheDocument();
      }
      for (const technology of role.technologies) {
        expect(within(article).getByText(technology)).toBeInTheDocument();
      }
    }
  });

  it("keeps an expanded older role open when a filter still matches it", async () => {
    const user = userEvent.setup();
    render(<CareerTimeline roles={PROFILE.career} />);

    const taldor = screen.getByRole("heading", { level: 3, name: "Taldor" });
    await user.click(taldor);
    expect(taldor.closest("details")).toHaveAttribute("open");

    await user.click(
      screen.getByRole("button", { name: /Leadership & Scale/i }),
    );
    expect(
      screen
        .getByRole("heading", { level: 3, name: "Taldor" })
        .closest("details"),
    ).toHaveAttribute("open");
  });

  it("announces how many roles a filter shows", async () => {
    const user = userEvent.setup();
    render(<CareerTimeline roles={PROFILE.career} />);

    await user.click(
      screen.getByRole("button", { name: /Leadership & Scale/i }),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 3 of 7 roles",
    );
  });

  it("handles short lists, missing technologies, and no roles", () => {
    const { container, rerender } = render(
      <CareerTimeline
        roles={[
          createMockCareerRole({ id: "a", company: "Full Corp" }),
          createMockCareerRole({
            id: "b",
            company: "Minimal Corp",
            technologies: [],
          }),
        ]}
      />,
    );

    expect(container.querySelector("details")).toBeNull();
    expect(screen.queryByText("Flagship Tenure")).not.toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Technologies used at Full Corp" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Technologies used at Minimal Corp" }),
    ).not.toBeInTheDocument();

    rerender(<CareerTimeline roles={[]} />);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
