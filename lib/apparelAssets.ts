/**
 * Centralized apparel image configuration.
 * Replace any path here with final studio photos later without modifying components.
 */
export const APPAREL_ASSETS = {
  shirts: {
    Cream: "/tee/cream-front.png",
    Black: "/tee/black-front.png",
  },
  layers: {
    halo: "/images/apparel/carlo_halo.png",
    orbit: "/images/apparel/carlo_orbit.png",
    portrait: {
      Cream: "/images/apparel/carlo_portrait.png",
      Black: "/images/apparel/carlo_portrait_outlined.png",
    },
  },
  fallbackArtwork: "/images/explore/carlo_artwork.png",
} as const;
