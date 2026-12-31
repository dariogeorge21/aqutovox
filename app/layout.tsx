import type { Metadata } from "next";
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/MotionProvider";
import { CanvasManagerProvider } from "@/components/CanvasManager";
import { SiteHeader } from "@/components/SiteHeader";
import { OpeningSequence } from "@/components/OpeningSequence";
import { DebugOverlay } from "@/components/DebugOverlay";
import {
  SITE_URL,
  SITE_NAME,
  SITE_TITLE,
  SITE_DESCRIPTION,
} from "@/lib/siteConfig";
import { FEATURED_CARLO_PRODUCT } from "@/lib/order";

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken-grotesk",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: "/images/chapel_wallpaper.jpg",
        width: 1376,
        height: 768,
        alt: "AQUTOVOX — Faith meets creativity.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/images/chapel_wallpaper.jpg"],
  },
  icons: {
    icon: "/images/aqutovox_symbol_white.png",
    apple: "/images/aqutovox_symbol_white.png",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/images/aqutovox_symbol_white.png`,
      slogan: "Creativity with a purpose. Everything for His glory.",
    },
    {
      "@type": "Product",
      name: FEATURED_CARLO_PRODUCT.name,
      category: FEATURED_CARLO_PRODUCT.category,
      image: `${SITE_URL}${FEATURED_CARLO_PRODUCT.images.Cream}`,
      offers: {
        "@type": "Offer",
        price: FEATURED_CARLO_PRODUCT.price,
        priceCurrency: "INR",
        url: `${SITE_URL}/#order`,
      },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bodoniModa.variable} ${hankenGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CanvasManagerProvider>
          <MotionProvider>
            <OpeningSequence />
            <SiteHeader />
            <main id="main-content" tabIndex={-1} className="flex-1 w-full overflow-x-clip focus:outline-none">
              {children}
            </main>
            {process.env.NODE_ENV === "development" && <DebugOverlay />}
          </MotionProvider>
        </CanvasManagerProvider>
      </body>
    </html>
  );
}
