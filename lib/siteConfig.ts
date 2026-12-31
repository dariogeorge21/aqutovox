/**
 * Centralized site configuration, scroll lengths, breakpoint, and motion tokens.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://aqutovox.vercel.app";

export const SITE_NAME = "AQUTOVOX";
export const SITE_TAGLINE = "A Voice Proclaiming Christ";
export const SITE_TITLE = "AQUTOVOX | A Voice Proclaiming Christ";
export const SITE_DESCRIPTION =
  "Creativity with a purpose. Meaningful clothing, digital art and creative expressions inspired by faith and created with purpose.";

/** Single source of truth for breakpoint: >= 1024px desktop, < 1024px mobile */
export const DESKTOP_BREAKPOINT_PX = 1024;
export const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

/** Shortened unified scroll journey lengths (single source of truth) */
export const SECTION_HEIGHTS = {
  hero: { desktop: "180vh", mobile: "140vh" },
  explore: { desktop: "240vh", mobile: "240vh" },
  apparel: { desktop: "300vh", mobile: "220vh" },
  accessories: { desktop: "240vh", mobile: "180vh" },
  purpose: { desktop: "420vh", mobile: "300vh" },
  wallpapers: { desktop: "280vh", mobile: "220vh" },
  closing: { desktop: "200vh", mobile: "160vh" },
} as const;

export const EASING = {
  enter: "cubic-bezier(0.16, 1, 0.3, 1)",
  move: "cubic-bezier(0.65, 0, 0.35, 1)",
} as const;

export const DURATIONS = {
  feedback: 0.2,
  interface: 0.5,
  scene: 0.9,
} as const;
