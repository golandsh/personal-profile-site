import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HeroSection } from "@/components/HeroSection";
import { PROFILE } from "@/data/profile";
import { setDigitalTwinAvailability } from "@/lib/digital-twin-availability";

describe("HeroSection", () => {
  afterEach(() => {
    act(() => setDigitalTwinAvailability(true));
  });

  it("leads with the name, title, portrait and two main actions", () => {
    render(<HeroSection />);

    expect(
      screen.getByRole("heading", { level: 1, name: PROFILE.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(PROFILE.title)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: PROFILE.name })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my work" })).toHaveAttribute(
      "href",
      "/portfolio",
    );
    expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute(
      "href",
      "/#contact",
    );
    expect(
      screen.getByRole("button", { name: "Ask My Digital Twin" }),
    ).toBeInTheDocument();
  });

  it("shows real facts instead of words styled as statistics", () => {
    render(<HeroSection />);

    expect(screen.getByText("4–6 → 1")).toBeInTheDocument();
    expect(screen.queryByText("SYSTEMS")).not.toBeInTheDocument();
    expect(screen.queryByText("AI TOOLS")).not.toBeInTheDocument();
  });

  it("keeps both main actions when the chat is unavailable", () => {
    act(() => setDigitalTwinAvailability(false));
    render(<HeroSection />);

    expect(
      screen.queryByRole("button", { name: "Ask My Digital Twin" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});
