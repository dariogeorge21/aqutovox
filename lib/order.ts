import { APPAREL_ASSETS } from "@/lib/apparelAssets";

export type ShirtColour = "Cream" | "Black";
export type ShirtSize = "S" | "M" | "L" | "XL" | "XXL";

export interface ApparelProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  currencySymbol: string;
  description: string;
  colours: ShirtColour[];
  sizes: ShirtSize[];
  unavailableSizes?: Partial<Record<ShirtColour, ShirtSize[]>>;
  images: Partial<Record<ShirtColour, string>>;
}

/**
 * Show product description only when explicitly enabled once copy is finalized.
 */
export const showDescription = false;

/**
 * Single shared WhatsApp ordering URL builder used by ApparelSection
 * and future /products/[slug] pages so the message format stays identical.
 */
export function buildWhatsAppOrderMessage(
  productName: string,
  colour: ShirtColour,
  size: ShirtSize
): string {
  return `Hello AQUTOVOX, I would like to order the ${productName} Oversized T-shirt (${colour}, Size ${size}).`;
}

export function buildWhatsAppOrderUrl(
  productName: string,
  colour: ShirtColour,
  size: ShirtSize,
  phoneNumber = ""
): string {
  const message = buildWhatsAppOrderMessage(productName, colour, size);
  const base = phoneNumber ? `https://wa.me/${phoneNumber}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

/**
 * Featured product definition matching Stitch Apparel screens.
 * Used because this starter repo does not yet include Supabase queries or /products/[slug].
 */
export const FEATURED_CARLO_PRODUCT: ApparelProduct = {
  id: "carlo-oversized-tee",
  slug: "carlo",
  name: "CArlo",
  category: "Oversized T-shirts",
  price: 600,
  currencySymbol: "₹",
  description:
    "Inspired by the witness of St. Carlo Acutis and his example of using technology in service of Christ.",
  colours: ["Cream", "Black"],
  sizes: ["S", "M", "L", "XL", "XXL"],
  unavailableSizes: {},
  images: {
    Cream: APPAREL_ASSETS.shirts.Cream,
    Black: APPAREL_ASSETS.shirts.Black,
  },
};
