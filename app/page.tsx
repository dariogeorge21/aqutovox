import { Hero } from "@/components/hero/Hero";

export default function Home() {
  return (
    <>
      <Hero />

      {/* Empty burgundy placeholder below hero until Section 3 exists */}
      <section
        data-theme="burgundy"
        aria-label="Next section placeholder"
        className="w-full h-screen bg-[#681F35]"
      />

      {/* Section anchor targets past sticky hero so links land cleanly */}
      <section
        id="apparel"
        data-theme="burgundy"
        aria-label="Apparel section"
        className="w-full min-h-[90vh] bg-[#681F35] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[#F7F2E9] font-normal m-0">
            Apparel
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[#F7F2E9] mt-4 mb-0">
            Wear what you believe.
          </p>
        </div>
      </section>

      <section
        id="accessories"
        data-theme="cream"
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
        data-theme="teal"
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
