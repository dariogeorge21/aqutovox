import Link from "next/link";

export const metadata = {
  title: "Page not found | AQUTOVOX",
  description: "This page is not here.",
};

export default function NotFound() {
  return (
    <section
      data-theme="night"
      aria-label="Page not found"
      className="relative w-full min-h-[100svh] bg-[#120D0B] text-[#F7F2E9] overflow-hidden flex flex-col justify-center px-[20px] min-[1024px]:px-[64px]"
    >
      {/* Dimmed chapel wallpaper backdrop */}
      <img
        src="/images/chapel_wallpaper.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-15 brightness-75 pointer-events-none select-none z-0"
      />

      {/* Quiet flickering candle (pure SVG + CSS, zero WebGL) */}
      <svg
        viewBox="0 0 80 180"
        aria-hidden="true"
        className="absolute left-[28px] min-[1024px]:left-[112px] bottom-0 w-[48px] h-[108px] min-[1024px]:w-[64px] min-[1024px]:h-[144px] pointer-events-none z-10"
      >
        <rect x="24" y="64" width="32" height="116" fill="#2A201B" />
        <rect x="24" y="64" width="32" height="6" fill="#46352C" />
        <rect x="39" y="50" width="2" height="14" fill="#120D0B" />
        <g className="candle-flame">
          <path
            d="M 40 16 C 48 30 50 44 40 50 C 30 44 32 30 40 16 Z"
            fill="#C8963E"
          />
          <path
            d="M 40 28 C 44 36 44 44 40 48 C 36 44 36 36 40 28 Z"
            fill="#F7F2E9"
          />
        </g>
      </svg>

      {/* Content */}
      <div className="relative z-20 flex flex-col items-start pb-16 min-[1024px]:pb-0">
        <h1 className="font-headline font-normal text-[52px] min-[1024px]:text-[96px] leading-[1.08] text-[#F7F2E9] m-0 mb-8 min-[1024px]:mb-10">
          This page
          <br />
          is not here.
        </h1>

        <div className="w-full min-[1024px]:w-auto flex flex-col min-[1024px]:flex-row items-center gap-6 min-[1024px]:gap-8">
          <Link
            href="/"
            className="w-full min-[1024px]:w-auto h-[56px] px-8 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] font-medium inline-flex items-center justify-center no-underline hover:bg-[#FAE7D5] transition-colors"
          >
            Back to home
          </Link>

          <Link
            href="/#order"
            className="hero-underline-link text-[15px]"
          >
            Explore store
          </Link>
        </div>
      </div>
    </section>
  );
}
