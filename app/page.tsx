import { Hero } from "@/components/hero/Hero";
import { ExploreSection } from "@/components/explore/ExploreSection";
import { ApparelSection } from "@/components/apparel/ApparelSection";
import { AccessoriesSection } from "@/components/accessories/AccessoriesSection";
import { PurposeSection } from "@/components/purpose/PurposeSection";
import { WallpapersSection } from "@/components/wallpapers/WallpapersSection";
import { ClosingSection } from "@/components/footer/ClosingSection";
import { SiteFooter } from "@/components/footer/SiteFooter";

export default function Home() {
  return (
    <>
      <Hero />
      <ExploreSection />
      <ApparelSection />
      <AccessoriesSection />
      <PurposeSection />
      <WallpapersSection />
      <ClosingSection />
      <SiteFooter />
    </>
  );
}
