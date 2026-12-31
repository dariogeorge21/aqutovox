import type { Metadata } from "next";
import { WALLPAPERS } from "@/lib/wallpapers";
import { WallpaperGallery } from "@/components/wallpapers/WallpaperGallery";
import { SiteFooter } from "@/components/footer/SiteFooter";

export const metadata: Metadata = {
  title: "Wallpapers | AQUTOVOX",
  description: "Inspiration for your screens. Faith-inspired digital wallpapers from AQUTOVOX.",
  alternates: {
    canonical: "/wallpapers",
  },
};

export default function WallpapersPage() {
  return (
    <>
      <WallpaperGallery items={WALLPAPERS} />
      <SiteFooter />
    </>
  );
}
