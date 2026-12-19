import { afterEach, describe, expect, it, vi } from "vitest";
import { getSiteUrl } from "@/lib/env";

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["https://example.com", "preview.vercel.app", "https://example.com/"],
    ["", "profile.vercel.app", "https://profile.vercel.app/"],
    ["", "", "http://localhost:3000/"],
  ])("resolves SITE_URL=%j with Vercel host %j to %s", (site, vercel, expected) => {
    vi.stubEnv("SITE_URL", site);
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", vercel);

    expect(getSiteUrl().href).toBe(expected);
  });

  it("rejects an invalid SITE_URL instead of publishing broken links", () => {
    vi.stubEnv("SITE_URL", "not a url");

    expect(() => getSiteUrl()).toThrow("SITE_URL is invalid");
  });
});
