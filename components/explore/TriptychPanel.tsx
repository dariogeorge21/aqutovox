"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export type PanelId = "apparel" | "wallpapers" | "accessories";

interface TriptychPanelProps {
  id: PanelId;
  active: boolean;
  isDesktop: boolean;
  reducedMotion: boolean;
  drift?: { x: number; y: number };
  wallpaperScale?: number;
  expandProgress?: number; // 0..1 during 80-100% apparel cream exit
  onEnter?: () => void;
  onLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function TriptychPanel({
  id,
  active,
  isDesktop,
  reducedMotion,
  drift = { x: 0, y: 0 },
  wallpaperScale = 1,
  expandProgress = 0,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
  onClick,
}: TriptychPanelProps) {
  const [imgLoaded, setImgLoaded] = useState(false);

  if (id === "apparel") {
    const contentFade = Math.max(0, 1 - expandProgress * 1.4);
    return (
      <Link
        href="/#apparel"
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onClick}
        className={`relative block w-full h-full no-underline overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#681F35] focus-visible:-outline-offset-4`}
        style={{
          // Seamless background matched to St. Carlo portrait highlights -> blends to #F7F2E9 on exit
          backgroundColor: expandProgress > 0.02 ? "#F7F2E9" : "#FAE7D5",
          color: "#681F35",
          transition: reducedMotion
            ? "opacity 0.2s ease"
            : "background-color 0.25s linear",
        }}
      >
        {isDesktop ? (
          <div
            className="w-full h-full relative flex flex-col justify-between"
            style={{ opacity: contentFade }}
          >
            {/* Artwork frame — whole St. Carlo portrait, shifts cleanly to side when active */}
            <div
              className="absolute inset-y-0 left-0 flex items-center justify-center p-[24px] overflow-hidden"
              style={{
                right: active ? "44%" : "0%",
                bottom: active ? "0%" : "25%",
                transition: reducedMotion
                  ? "none"
                  : "right 0.7s cubic-bezier(0.65, 0, 0.35, 1), bottom 0.7s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              <div
                className="relative w-full h-full flex items-center justify-center"
                style={{
                  transform: reducedMotion
                    ? "none"
                    : `translate3d(${drift.x.toFixed(1)}px, ${drift.y.toFixed(1)}px, 0)`,
                  transition: "transform 0.25s ease-out",
                }}
              >
                <Image
                  src="/images/explore/carlo_artwork.png"
                  alt="St. Carlo Acutis graphic artwork"
                  width={637}
                  height={1055}
                  loading="lazy"
                  sizes="(max-width: 1024px) 140px, 32vw"
                  onLoad={() => setImgLoaded(true)}
                  className="max-h-full max-w-full w-auto h-auto object-contain"
                  style={{
                    opacity: imgLoaded ? 1 : 0,
                    transition: "opacity 0.35s ease",
                  }}
                />
              </div>
            </div>

            {/* Caption moves beside artwork at 56px when active */}
            <div
              className="absolute px-[24px] flex flex-col justify-center gap-[8px]"
              style={{
                left: active ? "54%" : "0%",
                right: "0%",
                bottom: active ? "50%" : "0%",
                transform: active ? "translateY(50%)" : "translateY(0%)",
                height: active ? "auto" : "150px",
                transition: reducedMotion
                  ? "none"
                  : "left 0.7s cubic-bezier(0.65, 0, 0.35, 1), bottom 0.7s cubic-bezier(0.65, 0, 0.35, 1), transform 0.7s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              <h3
                className="font-headline font-normal text-[#681F35] m-0 tracking-normal"
                style={{
                  fontSize: active ? "56px" : "34px",
                  lineHeight: active ? "60px" : "38px",
                  transition: reducedMotion
                    ? "none"
                    : "font-size 0.55s cubic-bezier(0.65, 0, 0.35, 1), line-height 0.55s cubic-bezier(0.65, 0, 0.35, 1)",
                }}
              >
                T-shirts &amp; Clothing
              </h3>
              <p className="font-body text-[16px] leading-[22px] text-[#681F35] m-0">
                Wear what you believe.
              </p>
            </div>
          </div>
        ) : (
          /* Mobile/tablet horizontal row matching Explore / Mobile / Open */
          <div
            className="w-full h-full px-[20px] grid grid-cols-[1fr_auto] items-center gap-[16px]"
            style={{ opacity: contentFade }}
          >
            <div className="flex flex-col gap-[4px]">
              <h3 className="font-headline text-[28px] leading-[32px] font-normal text-[#681F35] m-0">
                T-shirts &amp; Clothing
              </h3>
              <p className="font-body text-[15px] leading-[22px] text-[#681F35] m-0">
                Wear what you believe.
              </p>
            </div>
            <div className="h-[136px] flex items-center justify-end">
              <Image
                src="/images/explore/carlo_artwork.png"
                alt="St. Carlo Acutis graphic artwork"
                width={637}
                height={1055}
                loading="lazy"
                sizes="120px"
                onLoad={() => setImgLoaded(true)}
                className="h-full w-auto object-contain"
                style={{
                  opacity: imgLoaded ? 1 : 0,
                  transition: "opacity 0.35s ease",
                }}
              />
            </div>
          </div>
        )}
      </Link>
    );
  }

  if (id === "wallpapers") {
    return (
      <Link
        href="/#wallpapers"
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onClick}
        className="relative block w-full h-full bg-[#120D0B] text-[#F7F2E9] no-underline overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8963E] focus-visible:-outline-offset-4"
      >
        <div className="w-full h-full flex flex-col">
          {/* Adoration wallpaper artwork */}
          <div
            className={`relative w-full bg-[#120D0B] overflow-hidden flex items-center justify-center ${
              isDesktop ? "h-[75%]" : "h-[64%]"
            }`}
          >
            <div
              className="w-full h-full flex items-center justify-center"
              style={{
                transform: reducedMotion
                  ? "none"
                  : `translate3d(${drift.x.toFixed(1)}px, ${drift.y.toFixed(1)}px, 0) scale(${wallpaperScale.toFixed(3)})`,
                transition: "transform 0.25s ease-out",
              }}
            >
              <Image
                src="/images/explore/adoration_wallpaper.jpg"
                alt="Adoration monstrance wallpaper"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 55vw"
                onLoad={() => setImgLoaded(true)}
                className="object-contain"
                style={{
                  opacity: imgLoaded ? 1 : 0,
                  transition: "opacity 0.35s ease",
                }}
              />
            </div>
          </div>

          {/* Caption block */}
          <div
            className={`w-full bg-[#120D0B] flex flex-col justify-center gap-[6px] ${
              isDesktop ? "h-[25%] px-[32px]" : "h-[36%] px-[20px]"
            }`}
          >
            <h3
              className={`font-headline font-normal text-[#F7F2E9] m-0 tracking-normal ${
                isDesktop
                  ? "text-[56px] leading-[60px]"
                  : "text-[40px] leading-[46px]"
              }`}
            >
              Wallpapers
            </h3>
            <p className="font-body text-[16px] leading-[22px] text-[#F7F2E9] m-0">
              Inspiration for your screens.
            </p>
          </div>
        </div>
      </Link>
    );
  }

  // Accessories panel (Mint #8DD8D0, burgundy #681F35 text + animated burgundy arc)
  const arcCircumference = 2 * Math.PI * 210;
  return (
    <Link
      href="/#accessories"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={onClick}
      className="relative block w-full h-full bg-[#8DD8D0] text-[#681F35] no-underline overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#681F35] focus-visible:-outline-offset-4"
    >
      {isDesktop ? (
        <div className="w-full h-full flex flex-col">
          <div className="relative h-[75%] w-full bg-[#8DD8D0] overflow-hidden">
            <svg
              aria-hidden="true"
              viewBox="0 0 328 450"
              className="absolute inset-0 w-full h-full"
              fill="none"
            >
              <circle
                cx="310"
                cy="225"
                r="210"
                stroke="#681F35"
                strokeWidth="1.5"
                strokeDasharray={arcCircumference}
                strokeDashoffset={
                  reducedMotion
                    ? 0
                    : active
                      ? 0
                      : arcCircumference * 0.25
                }
                style={{
                  transition: reducedMotion
                    ? "none"
                    : "stroke-dashoffset 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            </svg>
          </div>

          <div className="h-[25%] w-full bg-[#8DD8D0] px-[24px] flex flex-col justify-center gap-[4px]">
            <h3
              className="font-headline font-normal text-[#681F35] m-0 tracking-normal"
              style={{
                fontSize: active ? "56px" : "34px",
                lineHeight: active ? "60px" : "38px",
                transition: reducedMotion
                  ? "none"
                  : "font-size 0.55s cubic-bezier(0.65, 0, 0.35, 1), line-height 0.55s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              Accessories
            </h3>
            <p className="font-body text-[16px] leading-[22px] text-[#681F35] m-0">
              Small details. Meaningful expressions.
            </p>
            <p className="font-body text-[14px] leading-[20px] text-[#681F35] m-0">
              Coming soon.
            </p>
          </div>
        </div>
      ) : (
        /* Mobile/tablet horizontal row matching Explore / Mobile / Open */
        <div className="relative w-full h-full bg-[#8DD8D0] px-[20px] flex items-center overflow-hidden">
          <div className="relative z-10 flex flex-col gap-[4px] max-w-[235px]">
            <h3 className="font-headline text-[28px] leading-[32px] font-normal text-[#681F35] m-0">
              Accessories
            </h3>
            <p className="font-body text-[15px] leading-[22px] text-[#681F35] m-0">
              Small details. Meaningful expressions.
            </p>
            <p className="font-body text-[14px] leading-[20px] text-[#681F35] m-0">
              Coming soon.
            </p>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 150 150"
            className="absolute right-0 top-0 h-[150px] w-[150px]"
            fill="none"
          >
            <circle cx="145" cy="75" r="95" stroke="#681F35" strokeWidth="1.5" />
          </svg>
        </div>
      )}
    </Link>
  );
}
