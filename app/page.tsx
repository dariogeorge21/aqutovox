import { Hero } from "@/components/hero/Hero";
import { ExploreSection } from "@/components/explore/ExploreSection";
import { ApparelSection } from "@/components/apparel/ApparelSection";
import { AccessoriesSection } from "@/components/accessories/AccessoriesSection";
import { PurposeSection } from "@/components/purpose/PurposeSection";
import { ClosingSection } from "@/components/footer/ClosingSection";
import { SiteFooter } from "@/components/footer/SiteFooter";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Section 3 (Explore) */}
      <ExploreSection />

      {/* Section 4 (Apparel exhibition & ordering) */}
      <ApparelSection />

      {/* Section 5 (Accessories 3D extruded wordmark tour) */}
      <AccessoriesSection />

      {/* Section 6 (Purpose horizontal gallery world) */}
      <PurposeSection />

      {/* Section 7 anchor placeholder (candle black -> burgundy seam into Dawn) */}
      <section
        id="wallpapers"
        data-theme="burgundy"
        aria-label="Wallpapers section"
        className="w-full min-h-[70vh] bg-[#681F35] text-[#F7F2E9] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[#F7F2E9] font-normal m-0">
            Wallpapers
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[#F7F2E9] mt-4 mb-0">
            Inspiration for your screens.
          </p>
        </div>
      </section>

      {/* Section 8 (Closing sunrise + particle portrait + footer) */}
      <ClosingSection />
      <SiteFooter />
    </>
  );
}
