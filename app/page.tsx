import { Hero } from "@/components/hero/Hero";
import { ExploreSection } from "@/components/explore/ExploreSection";
import { ApparelSection } from "@/components/apparel/ApparelSection";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Section 3 (Explore) */}
      <ExploreSection />

      {/* Section 4 (Apparel exhibition & ordering) */}
      <ApparelSection />

      {/* Existing Accessories section below (mint theme for Section 4 exit blend) */}
      <section
        id="accessories"
        data-theme="mint"
        aria-label="Accessories section"
        className="w-full min-h-[90vh] bg-[#8DD8D0] text-[#120D0B] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[#120D0B] font-normal m-0">
            Accessories
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[#120D0B] mt-4 mb-0">
            Coming soon.
          </p>
        </div>
      </section>

      <section
        id="wallpapers"
        data-theme="night"
        aria-label="Wallpapers section"
        className="w-full min-h-[90vh] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[var(--fg)] font-normal m-0">
            Wallpapers
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[var(--fg)] mt-4 mb-0">
            Inspiration for your screens.
          </p>
        </div>
      </section>
    </>
  );
}
