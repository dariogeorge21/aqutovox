export default function Home() {
  return (
    <>
      {/* Full-viewport chapel backdrop matching Stitch Section 1 reference (hero not yet built) */}
      <section
        data-theme="night"
        aria-label="Opening canvas"
        className="relative w-full min-h-screen bg-[#120D0B] overflow-hidden"
      >
        <img
          src="/images/chapel_wallpaper.jpg"
          alt="Candlelit chapel interior at night"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#120D0B]/70" />
      </section>

      {/* Section anchor targets for header scroll/theme/active-link verification */}
      <section
        id="apparel"
        data-theme="burgundy"
        aria-label="Apparel section"
        className="w-full min-h-[90vh] flex items-center px-[20px] min-[1025px]:px-[64px]"
      >
        <div className="max-w-xl">
          <h2 className="font-headline text-[40px] leading-[48px] text-[var(--fg)] font-normal m-0">
            Apparel
          </h2>
          <p className="font-body text-[18px] leading-[28px] text-[var(--fg)] mt-4 mb-0">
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
