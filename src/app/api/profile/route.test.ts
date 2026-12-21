import { describe, expect, it } from "vitest";
import { GET, OPTIONS } from "@/app/api/profile/route";
import { PORTFOLIO_PROJECTS } from "@/data/portfolio";
import { PROFILE } from "@/data/profile";
import { ProfileApiResponseSchema } from "@/lib/profile-api";

describe("GET /api/profile", () => {
  it("returns validated career, stack, portfolio, and contact data with no parameters", async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("cache-control")).toContain("public");

    const rawBody: unknown = await response.json();
    const parsed = ProfileApiResponseSchema.parse(rawBody);

    expect(parsed.profile.name).toBe(PROFILE.name);
    expect(parsed.profile.education).toEqual(PROFILE.education);
    expect(parsed.contact).toEqual({
      email: PROFILE.email,
      location: PROFILE.location,
      linkedinUrl: PROFILE.linkedinUrl,
      githubUrl: PROFILE.githubUrl,
      availabilityStatus: PROFILE.availabilityStatus,
    });
    expect(parsed.career).toEqual(PROFILE.career);
    expect(parsed.stack).toEqual(PROFILE.capabilities);
    expect(parsed.portfolio).toEqual(PORTFOLIO_PROJECTS);

    expect("monogram" in parsed.profile).toBe(false);
    expect("portraitPath" in parsed.profile).toBe(false);
  });

  it("responds to OPTIONS preflight with CORS headers", () => {
    const response = OPTIONS();
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-allow-methods")).toContain("GET");
  });
});
