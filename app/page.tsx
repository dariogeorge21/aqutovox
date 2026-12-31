import { Hero } from "@/components/hero/Hero";
import { ExploreSection } from "@/components/explore/ExploreSection";
import { ApparelSection } from "@/components/apparel/ApparelSection";
import { AccessoriesSection } from "@/components/accessories/AccessoriesSection";
import { PurposeSection } from "@/components/purpose/PurposeSection";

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

      {/* Next section anchor below (candle black matches Section 6 closing panel exactly) */}
      <section
        id="wallpapers"
        data-theme="night"
        aria-label="Wallpapers section"
        className="w-full min-h-[90vh] bg-[#120D0B] text-[#F7F2E9] flex items-center px-[20px] min-[1025px]:px-[64px]"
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
    </>
  );
}
