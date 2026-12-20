import { describe, expect, it } from "vitest";
import { isExternalHttpUrl } from "@/lib/safe-url";

describe("safe-url", () => {
  describe("isExternalHttpUrl", () => {
    it("accepts only trimmed https URLs without control characters or backslashes", () => {
      expect(isExternalHttpUrl("https://example.com")).toBe(true);
      expect(isExternalHttpUrl("  https://example.com/demo  ")).toBe(true);
      expect(isExternalHttpUrl("HTTPS://EXAMPLE.COM")).toBe(true);

      expect(isExternalHttpUrl("http://example.com")).toBe(false);
      expect(isExternalHttpUrl("mailto:golandsh@gmail.com")).toBe(false);
      expect(isExternalHttpUrl("/portfolio")).toBe(false);
      expect(isExternalHttpUrl("#anchor")).toBe(false);
      expect(isExternalHttpUrl("")).toBe(false);
      expect(isExternalHttpUrl("javascript:void(0)")).toBe(false);
      expect(isExternalHttpUrl("https://example.com\\evil")).toBe(false);
      expect(isExternalHttpUrl("java\tscript:alert(1)")).toBe(false);
      expect(isExternalHttpUrl("https://exam\nple.com")).toBe(false);
      expect(isExternalHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
      expect(isExternalHttpUrl("//evil.example.com/phish")).toBe(false);
    });
  });
});
