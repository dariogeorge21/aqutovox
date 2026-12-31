import { Hero } from "@/components/hero/Hero";
import { ExploreSection } from "@/components/explore/ExploreSection";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Section 3 (Explore) replaces the burgundy placeholder */}
      <ExploreSection />

      {/* Existing Apparel section below (cream background matches Explore 100% exit) */}
      <section
        id="apparel"
        data-theme="cream"
        data-blend="off"
        aria-label="Apparel section"
        className="w-full min-h-[90vh] bg-[#F7F2E9] text-[#681F35] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[#681F35] font-normal m-0">
            Apparel
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[#681F35] mt-4 mb-0">
            Wear what you believe.
          </p>
        </div>
      </section>

      <section
        id="accessories"
        data-theme="teal"
        aria-label="Accessories section"
        className="w-full min-h-[90vh] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[var(--fg)] font-normal m-0">
            Accessories
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[var(--fg)] mt-4 mb-0">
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
