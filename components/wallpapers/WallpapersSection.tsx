"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";

interface SlideItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  subtitle: string;
}

const SLIDES: SlideItem[] = [
  {
    id: "eucharist",
    src: "/images/explore/eucharist_wallpaper.jpg",
    alt: "Dark candlelit Catholic Eucharist chalice and sacred Host glowing in golden light.",
    title: "Wallpapers",
    subtitle: "Inspiration for your screens.",
  },
  {
    id: "adoration",
    src: "/images/explore/adoration_wallpaper.jpg",
    alt: "Antique gold monstrance lit by warm candlelight on candle-black background.",
    title: "Wallpapers",
    subtitle: "Inspiration for your screens.",
  },
];

/**
 * Section 7 (Wallpapers): full-screen moody editorial showcase with
 * opposite-direction horizontal scroll (sliding cleanly in from the left).
 * Bottom-left large typography, bottom-right download arrow icon only.
 */
export function WallpapersSection() {
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [progress, setProgress] = useState(0);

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
        if (Math.abs(p - lastP) > 0.0006) {
          lastP = p;
          setProgress(p);
        }

        // Seamless candle black (#120D0B) -> burgundy (#681F35) exit into Section 8 Dawn
        if (rect.top <= 40 && rect.bottom > 80) {
          const isBurg = p >= 0.84;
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

  // Smooth enter (0..0.12), opposite-side horizontal glide (0.14..0.76), smooth exit to burgundy (0.78..1.0)
  const enterT = reducedMotion ? 1 : Math.max(0, Math.min(1, progress / 0.14));
  const slideRaw = reducedMotion ? 0 : Math.max(0, Math.min(1, (progress - 0.14) / 0.62));
  const slideEased = slideRaw * slideRaw * (3 - 2 * slideRaw);
  const exitBurgundy = reducedMotion
    ? 0
    : Math.max(0, Math.min(1, (progress - 0.78) / 0.22));

  // Reverse of Section 6 (Purpose moves 0 -> -max left; Wallpapers glides -100vw -> 0vw)
  const trackXvw = -100 + slideEased * 100;
  const activeSlide = slideEased >= 0.5 ? SLIDES[0] : SLIDES[1];

  const imgScale = reducedMotion ? 1 : 1.07 - enterT * 0.04 - slideEased * 0.03;

  if (reducedMotion) {
    return (
      <section
        id="wallpapers"
        data-theme="night"
        aria-label="Wallpapers"
        className="w-full bg-[#120D0B] text-[#F7F2E9]"
      >
        {SLIDES.slice().reverse().map((slide) => (
          <div
            key={slide.id}
            className="relative w-full h-[100svh] overflow-hidden"
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              loading="lazy"
              sizes="100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(18,13,11,0.18) 0%, rgba(18,13,11,0.08) 45%, rgba(18,13,11,0.78) 100%)",
              }}
            />
            <div className="absolute inset-x-0 bottom-0 px-[20px] min-[1024px]:px-[64px] pb-[32px] min-[1024px]:pb-[56px] flex items-end justify-between gap-6">
              <div>
                <h2
                  className="font-headline font-normal text-[#F7F2E9] m-0 leading-[0.95] tracking-normal"
                  style={{ fontSize: "clamp(52px, min(9.5vw, 14svh), 144px)" }}
                >
                  {slide.title}
                </h2>
                <p className="font-body text-[17px] min-[1024px]:text-[20px] leading-[1.4] text-[#F7F2E9]/90 m-0 mt-3">
                  {slide.subtitle}
                </p>
              </div>
              <a
                href={slide.src}
                download
                aria-label="Download wallpaper"
                className="w-[56px] h-[56px] min-w-[48px] min-h-[48px] bg-[#F7F2E9] text-[#681F35] inline-flex items-center justify-center shrink-0 hover:bg-[#FAE7D5] transition-colors"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  aria-hidden="true"
                >
                  <path d="M12 3v12" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M4 19h16" />
                </svg>
              </a>
            </div>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section
      ref={wrapperRef}
      id="wallpapers"
      data-theme="night"
      data-blend="off"
      aria-label="Wallpapers"
      className="relative w-full bg-[#120D0B] text-[#F7F2E9]"
      style={{
        height: isMobile
          ? SECTION_HEIGHTS.wallpapers.mobile
          : SECTION_HEIGHTS.wallpapers.desktop,
      }}
    >
      <div className="sticky top-0 w-full h-[100svh] overflow-hidden bg-[#120D0B]">
        {/* Horizontal full-screen slide track (moves opposite direction: -100vw -> 0vw) */}
        <div
          className="flex h-full will-change-transform"
          style={{
            width: "200vw",
            transform: `translate3d(${trackXvw.toFixed(3)}vw, 0, 0)`,
          }}
        >
          {SLIDES.map((slide) => (
            <div
              key={slide.id}
              className="relative w-[100vw] h-full shrink-0 overflow-hidden bg-[#120D0B]"
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                loading="lazy"
                sizes="100vw"
                className="object-cover will-change-transform"
                style={{
                  transform: `scale(${imgScale.toFixed(3)})`,
                }}
              />
            </div>
          ))}
        </div>

        {/* Subtle bottom editorial scrim so cream typography stays crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              "linear-gradient(180deg, rgba(18,13,11,0.22) 0%, rgba(18,13,11,0.06) 45%, rgba(18,13,11,0.78) 100%)",
          }}
        />

        {/* Quiet burgundy exit veil rising cleanly into Section 8 Dawn */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 bg-[#681F35]"
          style={{ opacity: exitBurgundy }}
        />

        {/* Bottom-left large typography + bottom-right download arrow icon */}
        <div
          className="absolute inset-x-0 bottom-0 z-20 px-[20px] min-[1024px]:px-[64px] pb-[32px] min-[1024px]:pb-[56px] flex items-end justify-between gap-6"
          style={{
            paddingBottom: isMobile
              ? "calc(2rem + env(safe-area-inset-bottom, 0px))"
              : undefined,
            opacity: Math.max(0, Math.min(1, enterT * 1.15) * (1 - exitBurgundy * 1.3)),
            transform: `translate3d(0, ${((1 - enterT) * 28).toFixed(1)}px, 0)`,
          }}
        >
          <div className="max-w-[82%]">
            <h2
              className="font-headline font-normal text-[#F7F2E9] m-0 leading-[0.94] tracking-normal"
              style={{ fontSize: "clamp(52px, min(9.5vw, 14svh), 144px)" }}
            >
              Wallpapers
            </h2>
            <p className="font-body text-[17px] min-[1024px]:text-[20px] leading-[1.4] text-[#F7F2E9]/90 m-0 mt-3">
              Inspiration for your screens.
            </p>
          </div>

          {/* Download arrow icon only (bottom right) */}
          <a
            href={activeSlide.src}
            download
            aria-label="Download wallpaper"
            className="w-[56px] h-[56px] min-w-[48px] min-h-[48px] bg-[#F7F2E9] text-[#681F35] inline-flex items-center justify-center shrink-0 hover:bg-[#C8963E] hover:text-[#120D0B] active:scale-[0.96] transition-all duration-200"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="square"
              strokeLinejoin="miter"
              aria-hidden="true"
            >
              <path d="M12 3v12" />
              <path d="M7 10l5 5 5-5" />
              <path d="M4 19h16" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
