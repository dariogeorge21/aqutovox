"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMotion } from "@/components/MotionProvider";

const FOOTER_LINKS = [
  { label: "Apparel", href: "/#apparel" },
  { label: "Accessories", href: "/#accessories" },
  { label: "Wallpapers", href: "/#wallpapers" },
  { label: "Our Story", href: "/about" },
];

export function SiteFooter() {
  const { reducedMotion, scrollTo } = useMotion();
  const footerRef = useRef<HTMLElement>(null);
  const [entered, setEntered] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [year, setYear] = useState<number>(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    if (reducedMotion) {
      setEntered(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  const handleBackToTop = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (reducedMotion) {
      window.scrollTo({ top: 0, behavior: "auto" });
      document.getElementById("main-content")?.focus();
      return;
    }
    scrollTo(0);
    setTimeout(() => {
      document.getElementById("main-content")?.focus();
    }, 900);
  };

  return (
    <footer
      ref={footerRef}
      className="w-full min-h-[480px] min-[1024px]:min-h-[560px] bg-[#F7F2E9] text-[#681F35] px-[20px] min-[1024px]:px-[64px] pt-10 flex flex-col justify-between"
      style={{
        paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="w-full">
        {/* Top unbroken 2px gold line drawing left to right as footer enters */}
        <div
          aria-hidden="true"
          className="w-full h-[2px] bg-[#C8963E] origin-left mb-10 min-[1024px]:mb-14"
          style={{
            transform: entered ? "scaleX(1)" : "scaleX(0)",
            transition: reducedMotion
              ? "none"
              : "transform 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />

        {/* Desktop 12-column grid (5 / 3 / 4), mobile vertical stack */}
        <div className="w-full grid grid-cols-1 min-[1024px]:grid-cols-12 gap-10 min-[1024px]:gap-8 items-start">
          {/* Left 5 cols: Complete burgundy logo + tagline */}
          <div className="min-[1024px]:col-span-5 flex flex-col items-start gap-5 min-[1024px]:gap-6">
            <img
              src="/images/aqutovox_logo_burgundy.png"
              alt="AQUTOVOX"
              className="h-[150px] min-[1024px]:h-[200px] w-auto object-contain block"
              style={{
                opacity: entered ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : "opacity 0.6s ease 0.45s",
              }}
            />
            <p className="font-body text-[17px] leading-normal text-[#5F5851] m-0">
              Creativity with a purpose. Everything for His glory.
            </p>
          </div>

          {/* Middle 3 cols: Explore links */}
          <div className="min-[1024px]:col-span-3 flex flex-col items-start">
            <p className="font-body text-[15px] font-bold text-[#681F35] m-0 mb-5">
              Explore
            </p>
            <nav
              aria-label="Footer navigation"
              className="w-full flex flex-col items-start gap-1 min-[1024px]:gap-3"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {FOOTER_LINKS.map((link, idx) => {
                const isActive = hoveredIdx === idx;
                const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    className="relative min-h-[48px] min-[1024px]:min-h-0 inline-flex items-center font-headline font-normal text-[30px] min-[1024px]:text-[28px] leading-tight text-[#681F35] no-underline"
                    style={{
                      opacity: isDimmed ? 0.68 : 1,
                      transform:
                        isActive && !reducedMotion
                          ? "translate3d(8px, 0, 0)"
                          : "translate3d(0, 0, 0)",
                      transition: reducedMotion
                        ? "opacity 0.2s ease"
                        : "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease",
                    }}
                  >
                    <span className="relative">
                      {link.label}
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 -bottom-[2px] h-[1px] bg-[#C8963E] origin-left"
                        style={{
                          transform: isActive ? "scaleX(1)" : "scaleX(0)",
                          transition: reducedMotion
                            ? "none"
                            : "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                      />
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right 4 cols: Our inspiration */}
          <div className="min-[1024px]:col-span-4 flex flex-col items-start">
            <p className="font-body text-[15px] font-bold text-[#681F35] m-0 mb-5">
              Our inspiration
            </p>
            <p className="font-body text-[17px] leading-relaxed text-[#5F5851] m-0 max-w-[380px]">
              Inspired by the witness of St. Carlo Acutis and his example of using
              technology in service of Christ.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom row: automatic copyright year + Back to top */}
      <div className="w-full pt-12 flex items-center justify-between gap-4">
        <p className="font-body text-[14px] leading-[20px] text-[#5F5851] m-0">
          © {year} AQUTOVOX. All rights reserved.
        </p>
        <button
          type="button"
          onClick={handleBackToTop}
          className="min-h-[48px] min-[1024px]:min-h-0 px-0 bg-transparent border-0 font-body text-[14px] leading-[20px] text-[#681F35] cursor-pointer hover:underline shrink-0"
        >
          Back to top
        </button>
      </div>
    </footer>
  );
}
