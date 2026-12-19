import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

/** `/private-life` is left out while it only holds placeholder content. */
const INDEXED_PATHS = ["/", "/portfolio"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return INDEXED_PATHS.map((path) => ({ url: new URL(path, siteUrl).href }));
}
