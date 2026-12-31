import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteConfig";
import { WALLPAPERS } from "@/lib/wallpapers";

/**
 * Only real 200-status routes are included.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/wallpapers`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...WALLPAPERS.map((w) => ({
      url: `${SITE_URL}/wallpapers/${w.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
