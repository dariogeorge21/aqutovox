"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import { WallpaperLightbox } from "@/components/wallpapers/WallpaperLightbox";

const WALLPAPER_ASSET = "/images/explore/adoration_wallpaper.jpg";
const WALLPAPER_TITLE = "Adoration";
const WALLPAPER_ALT = "Antique gold monstrance lit by warm candlelight on candle-black background.";

/**
 * Section 7 (Wallpapers): candle-black sanctuary transitioning cleanly into
 * burgundy (#681F35) so Section 8 (Dawn) enters with zero seam.
 * Uses pure CSS lighting & scroll choreography (zero extra WebGL context).
 */
export function WallpapersSection() {
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const expandBtnRef = useRef<HTMLButtonElement>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setProgress(0.5);
      return;
    }

    let rafId = 0;
    let lastP = -1;
    let lastBg = "";

    const tick = () => {
      const el = wrapperRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const p = Math.max(0, Math.min(1, -rect.top / scrollable));
        if (Math.abs(p - lastP) > 0.0008) {
          lastP = p;
          setProgress(p);
        }

        // Seamless candle black (#120D0B) -> burgundy (#681F35) exit handoff into Section 8
        if (rect.top <= 40 && rect.bottom > 80) {
          const isBurg = p >= 0.82;
          const nextBg = isBurg ? "#681F35" : "#120D0B";
          if (nextBg !== lastBg) {
            lastBg = nextBg;
            document.documentElement.style.setProperty("--bg", nextBg);
            document.documentElement.style.setProperty("--fg", "#F7F2E9");
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Subtle reveal & exit blend into burgundy matching Section 8 start
  const imgScale = reducedMotion ? 1 : 1.08 - Math.min(1, progress / 0.55) * 0.08;
  const exitBurgundy = reducedMotion
    ? 0
    : Math.max(0, Math.min(1, (progress - 0.72) / 0.28));

  return (
    <>
      <section
        ref={wrapperRef}
        id="wallpapers"
        data-theme="night"
        data-blend="off"
        aria-label="Wallpapers"
        className="relative w-full bg-[#120D0B] text-[#F7F2E9]"
        style={{
          height: reducedMotion
            ? "auto"
            : isMobile
              ? SECTION_HEIGHTS.wallpapers.mobile
              : SECTION_HEIGHTS.wallpapers.desktop,
        }}
      >
        <div
          className={`w-full overflow-hidden bg-[#120D0B] ${
            reducedMotion
              ? "relative py-[80px]"
              : "sticky top-0 h-[100svh]"
          } flex flex-col justify-center px-[20px] min-[1024px]:px-[64px]`}
        >
          {/* Quiet warm burgundy veil rising cleanly into Section 8 Dawn */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[#681F35]"
            style={{ opacity: exitBurgundy }}
          />

          <div
            className="relative z-20 w-full max-w-[1312px] mx-auto grid grid-cols-1 min-[1024px]:grid-cols-12 gap-8 min-[1024px]:gap-12 items-center"
            style={{ opacity: Math.max(0.08, 1 - exitBurgundy * 1.15) }}
          >
            {/* Copy column */}
            <div className="min-[1024px]:col-span-5 flex flex-col items-start gap-4">
              <p className="font-body text-[14px] leading-[20px] text-[#F7F2E9]/75 m-0">
                Digital art
              </p>
              <h2 className="font-headline font-normal text-[#F7F2E9] m-0 text-[44px] leading-[1.06] min-[1024px]:text-[72px] min-[1024px]:leading-[1.02]">
                Wallpapers
              </h2>
              <p className="font-body text-[17px] min-[1024px]:text-[18px] leading-[28px] text-[#F7F2E9] m-0 max-w-[400px]">
                Inspiration for your screens.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-4">
                <a
                  href={WALLPAPER_ASSET}
                  download
                  className="h-[52px] px-7 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] font-medium inline-flex items-center justify-center no-underline hover:bg-[#FAE7D5] transition-colors"
                >
                  Download
                </a>
                <button
                  ref={expandBtnRef}
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="h-[52px] px-6 border border-[#C8963E] bg-transparent text-[#F7F2E9] font-body text-[15px] cursor-pointer hover:bg-[#681F35] transition-colors"
                >
                  Full screen
                </button>
              </div>
            </div>

            {/* Artwork preview frame */}
            <div className="min-[1024px]:col-span-7 relative aspect-[16/10] w-full overflow-hidden bg-[#120D0B] border border-[#C8963E]/30">
              <Image
                src={WALLPAPER_ASSET}
                alt={WALLPAPER_ALT}
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 56vw"
                className="object-contain"
                style={{
                  transform: `scale(${imgScale.toFixed(3)})`,
                  transition: reducedMotion ? "none" : "transform 0.2s ease-out",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      <WallpaperLightbox
        isOpen={lightboxOpen}
        imageSrc={WALLPAPER_ASSET}
        title={WALLPAPER_TITLE}
        alt={WALLPAPER_ALT}
        onClose={() => setLightboxOpen(false)}
        returnFocusRef={expandBtnRef}
      />
    </>
  );
}
