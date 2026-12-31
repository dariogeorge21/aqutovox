export type NavItemId = "apparel" | "accessories" | "wallpapers" | "our-story";

export interface NavItem {
  id: NavItemId;
  label: string;
  href: string;
  sectionId: string;
  tagline: string;
  /** Path to artwork image under /public, or null for type-only preview */
  image: string | null;
  imageAlt: string;
  /** Placement in desktop header grid */
  side: "left" | "right";
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "apparel",
    label: "Apparel",
    href: "/#apparel",
    sectionId: "apparel",
    tagline: "Wear what you believe.",
    // CArlo artwork not present in repo yet — renders solid tonal placeholder
    // until /images/carlo_artwork.jpg is added.
    image: null,
    imageAlt: "CArlo apparel artwork",
    side: "left",
  },
  {
    id: "accessories",
    label: "Accessories",
    href: "/#accessories",
    sectionId: "accessories",
    tagline: "Coming soon.",
    image: null,
    imageAlt: "",
    side: "left",
  },
  {
    id: "wallpapers",
    label: "Wallpapers",
    href: "/#wallpapers",
    sectionId: "wallpapers",
    tagline: "Inspiration for your screens.",
    image: "/images/chapel_wallpaper.jpg",
    imageAlt: "AQUTOVOX adoration wallpaper preview",
    side: "left",
  },
  {
    id: "our-story",
    label: "Our Story",
    href: "/about",
    sectionId: "about",
    tagline: "Faith. Creativity. Technology.",
    image: null,
    imageAlt: "",
    side: "right",
  },
];

export const LEFT_NAV_ITEMS = NAV_ITEMS.filter((item) => item.side === "left");
export const RIGHT_NAV_ITEMS = NAV_ITEMS.filter((item) => item.side === "right");

export const EXPLORE_STORE_HREF = "/#apparel";
export const EXPLORE_STORE_LABEL = "Explore store";

export const ANNOUNCEMENT_DESKTOP =
  "Creativity with a purpose. Everything for His glory.";
export const ANNOUNCEMENT_MOBILE = "Everything for His glory.";
export const MOBILE_TAGLINE = "A Voice Proclaiming Christ.";

export const THEME_COLORS: Record<string, { bg: string; fg: string }> = {
  night: { bg: "#120D0B", fg: "#F7F2E9" },
  burgundy: { bg: "#681F35", fg: "#F7F2E9" },
  cream: { bg: "#F7F2E9", fg: "#681F35" },
  teal: { bg: "#164E50", fg: "#F7F2E9" },
  mint: { bg: "#8DD8D0", fg: "#120D0B" },
};
