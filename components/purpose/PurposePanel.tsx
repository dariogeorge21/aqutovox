"use client";

import Image from "next/image";
import Link from "next/link";
import { APPAREL_ASSETS } from "@/lib/apparelAssets";
import { PURPOSE_CONTENT } from "@/lib/purposeContent";

export interface PurposePanelProps {
  id: "opening" | "faith" | "creativity" | "technology" | "closing";
  widthVw: number;
  isDesktop: boolean;
  isVertical: boolean;
  reducedMotion: boolean;
  /** Offset from screen center in viewport widths (-1..+1) for curved gallery wall rotation */
  centerOffset?: number;
  /** Panel local visibility (0..1) for masked headline & paragraph fade */
  visibility?: number;
  /** Scroll progress for subtle portrait rise & orbit parallax */
  progress?: number;
  onClosingFocus?: () => void;
}

export function PurposePanel({
  id,
  widthVw,
  isDesktop,
  isVertical,
  reducedMotion,
  centerOffset = 0,
  visibility = 1,
  progress = 0,
  onClosingFocus,
}: PurposePanelProps) {
  // Curved gallery wall: up to ±6° Y rotation near edges, perfectly flat at centre (desktop horizontal only)
  const rotY =
    !isDesktop || isVertical || reducedMotion
      ? 0
      : Math.max(-6, Math.min(6, centerOffset * 6));

  const wordParallaxX =
    isVertical || reducedMotion ? 0 : centerOffset * (isDesktop ? 55 : 22);

  const bodyOpacity = reducedMotion ? 1 : 0.25 + visibility * 0.75;

  const panelBgClass = isVertical
    ? id === "opening"
      ? "bg-[#164E50] text-[#F7F2E9]"
      : id === "faith"
        ? "bg-[#F7F2E9] text-[#681F35]"
        : id === "creativity"
          ? "bg-[#681F35] text-[#F7F2E9]"
          : "bg-[#120D0B] text-[#F7F2E9]"
    : "";

  const widthStyle = isVertical ? "100%" : `${widthVw}vw`;

  return (
    <div
      className={`relative shrink-0 h-full overflow-hidden flex flex-col justify-between ${panelBgClass} ${
        isVertical
          ? "min-h-[85svh] w-full py-[64px] px-[20px] min-[1024px]:px-[64px]"
          : "px-[20px] min-[1024px]:px-[64px] pt-[88px] pb-[56px]"
      }`}
      style={{
        width: widthStyle,
        transform: rotY !== 0 ? `rotateY(${rotY.toFixed(2)}deg)` : undefined,
        transformStyle: isDesktop && !isVertical ? "preserve-3d" : undefined,
      }}
    >
      {id === "opening" && (
        <>
          <div className="relative z-20 pt-[16px] min-[1024px]:pt-[40px] max-w-[1160px]">
            <h2
              className="font-headline font-normal text-[#F7F2E9] m-0 text-[40px] leading-[1.12] min-[1024px]:leading-[1.08]"
              style={
                isDesktop
                  ? { fontSize: "clamp(42px, min(5.8vw, 9.5svh), 88px)" }
                  : undefined
              }
            >
              <span className="block">{PURPOSE_CONTENT.opening.headlineLine1}</span>
              <span className="block">{PURPOSE_CONTENT.opening.headlineLine2}</span>
            </h2>
          </div>
          <div className="relative z-20 self-end max-w-[460px] pb-[20px]">
            <p
              className="font-body text-[17px] min-[1024px]:text-[18px] leading-[28px] text-[#F7F2E9] m-0"
              style={{ opacity: bodyOpacity, transition: "opacity 0.3s ease" }}
            >
              {PURPOSE_CONTENT.opening.body}
            </p>
          </div>
        </>
      )}

      {id === "faith" && (
        <>
          <div
            className="relative z-10 pt-[24px] min-[1024px]:pt-[48px]"
            style={{
              transform: `translate3d(${wordParallaxX.toFixed(1)}px, 0, 0)`,
            }}
          >
            <h3
              className="font-headline font-normal text-[#681F35] m-0 leading-none select-none"
              style={{
                fontSize: isDesktop
                  ? "clamp(96px, min(18vw, 24svh), 288px)"
                  : "clamp(54px, 16vw, 64px)",
              }}
            >
              {PURPOSE_CONTENT.faith.word}
            </h3>
          </div>
          <p
            className="relative z-20 max-w-[340px] font-body text-[18px] min-[1024px]:text-[20px] leading-snug text-[#681F35] m-0"
            style={{ opacity: bodyOpacity, transition: "opacity 0.3s ease" }}
          >
            {PURPOSE_CONTENT.faith.body}
          </p>
        </>
      )}

      {id === "creativity" && (
        <>
          <div
            className="relative z-10 flex justify-start min-[1024px]:justify-end pt-[16px] min-[1024px]:pt-[48px]"
            style={{
              transform: `translate3d(${wordParallaxX.toFixed(1)}px, 0, 0)`,
            }}
          >
            <h3
              className="font-headline font-normal text-[#F7F2E9] m-0 leading-none select-none whitespace-nowrap"
              style={{
                fontSize: isDesktop
                  ? "clamp(88px, min(16vw, 22svh), 260px)"
                  : "clamp(48px, 14.5vw, 64px)",
              }}
            >
              {PURPOSE_CONTENT.creativity.word}
            </h3>
          </div>

          {/* Portrait + Orbit layers ONLY (halo layer hidden so the continuous GoldLine is the single circle) */}
          <div
            className={`relative z-30 pointer-events-none flex items-center justify-center ${
              isDesktop
                ? "absolute left-[14%] top-[14%] h-[68%]"
                : "h-[360px] w-full my-2"
            }`}
            style={{
              transform: reducedMotion
                ? "none"
                : `translate3d(0, ${Math.max(0, 1 - Math.max(0, (progress - 0.34) / 0.14)) * 40}px, 0)`,
            }}
          >
            <div className="relative h-full aspect-[637/1055]">
              <Image
                src={APPAREL_ASSETS.layers.portrait.Cream}
                alt="St. Carlo Acutis portrait"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 220px, 380px"
                className="object-contain"
              />
              {/* Orbit layer with subtle extra parallax */}
              <div
                className="absolute inset-0"
                style={{
                  transform: reducedMotion
                    ? "none"
                    : `translate3d(${(centerOffset * 18).toFixed(1)}px, 0, 0)`,
                }}
              >
                <Image
                  src={APPAREL_ASSETS.layers.orbit}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 220px, 380px"
                  className="object-contain"
                />
              </div>
            </div>
          </div>

          <p
            className="relative z-30 self-start min-[1024px]:self-end max-w-[340px] font-body text-[18px] min-[1024px]:text-[20px] leading-snug text-[#F7F2E9] m-0"
            style={{ opacity: bodyOpacity, transition: "opacity 0.3s ease" }}
          >
            {PURPOSE_CONTENT.creativity.body}
          </p>
        </>
      )}

      {id === "technology" && (
        <>
          <div
            className="relative z-10 pt-[24px] min-[1024px]:pt-[48px]"
            style={{
              transform: `translate3d(${wordParallaxX.toFixed(1)}px, 0, 0)`,
            }}
          >
            <h3
              className="font-headline font-normal text-[#F7F2E9] m-0 leading-none select-none whitespace-nowrap"
              style={{
                fontSize: isDesktop
                  ? "clamp(88px, min(16vw, 22svh), 250px)"
                  : "clamp(46px, 13.5vw, 64px)",
              }}
            >
              {PURPOSE_CONTENT.technology.word}
            </h3>
          </div>
          <p
            className="relative z-20 max-w-[340px] font-body text-[18px] min-[1024px]:text-[20px] leading-snug text-[#F7F2E9] m-0"
            style={{ opacity: bodyOpacity, transition: "opacity 0.3s ease" }}
          >
            {PURPOSE_CONTENT.technology.body}
          </p>
        </>
      )}

      {id === "closing" && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-center text-center gap-8">
          <h3
            className="font-headline font-normal text-[#F7F2E9] m-0 text-[52px] leading-[1.05] max-w-[1000px]"
            style={
              isDesktop
                ? { fontSize: "clamp(52px, min(8.2vw, 13.5svh), 120px)" }
                : undefined
            }
          >
            {PURPOSE_CONTENT.closing.headline}
          </h3>

          <Link
            href={PURPOSE_CONTENT.closing.ctaHref}
            onFocus={onClosingFocus}
            className="hero-underline-link text-[16px]"
          >
            {PURPOSE_CONTENT.closing.ctaLabel}
          </Link>

          {/* 8px point of light gathering all gold squares — clear handoff anchor for Section 7 */}
          <span
            id="purpose-light-point"
            data-section7-origin="true"
            aria-hidden="true"
            className="block w-[8px] h-[8px] bg-[#C8963E] mt-4"
          />
        </div>
      )}
    </div>
  );
}
