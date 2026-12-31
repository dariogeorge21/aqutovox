"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import {
  PURPOSE_PANEL_WIDTHS_VW,
  PURPOSE_TOTAL_VW,
} from "@/lib/purposeContent";
import { PurposePanel } from "@/components/purpose/PurposePanel";
import { GoldLine } from "@/components/purpose/GoldLine";

interface PanelSpec {
  id: "opening" | "faith" | "creativity" | "technology" | "closing";
  startVw: number;
  widthVw: number;
  bg: string;
  fg: string;
}

const DESKTOP_PANELS: PanelSpec[] = [
  { id: "opening", startVw: 0, widthVw: PURPOSE_PANEL_WIDTHS_VW.opening, bg: "#164E50", fg: "#F7F2E9" },
  { id: "faith", startVw: 100, widthVw: PURPOSE_PANEL_WIDTHS_VW.faith, bg: "#F7F2E9", fg: "#681F35" },
  { id: "creativity", startVw: 210, widthVw: PURPOSE_PANEL_WIDTHS_VW.creativity, bg: "#681F35", fg: "#F7F2E9" },
  { id: "technology", startVw: 340, widthVw: PURPOSE_PANEL_WIDTHS_VW.technology, bg: "#120D0B", fg: "#F7F2E9" },
  { id: "closing", startVw: 480, widthVw: PURPOSE_PANEL_WIDTHS_VW.closing, bg: "#120D0B", fg: "#F7F2E9" },
];

const MOBILE_PANELS: PanelSpec[] = [
  { id: "opening", startVw: 0, widthVw: 100, bg: "#164E50", fg: "#F7F2E9" },
  { id: "faith", startVw: 100, widthVw: 100, bg: "#F7F2E9", fg: "#681F35" },
  { id: "creativity", startVw: 200, widthVw: 100, bg: "#681F35", fg: "#F7F2E9" },
  { id: "technology", startVw: 300, widthVw: 100, bg: "#120D0B", fg: "#F7F2E9" },
  { id: "closing", startVw: 400, widthVw: 100, bg: "#120D0B", fg: "#F7F2E9" },
];

const FOREGROUND_SQUARES = [
  { leftVw: 128, top: "24%", size: 8 },
  { leftVw: 248, top: "72%", size: 10 },
  { leftVw: 392, top: "18%", size: 7 },
  { leftVw: 465, top: "68%", size: 9 },
];

function getThemeAtCenter(centerVw: number, panels: PanelSpec[]): { bg: string; fg: string } {
  for (let i = panels.length - 1; i >= 0; i--) {
    if (centerVw >= panels[i].startVw - 14) {
      return { bg: panels[i].bg, fg: panels[i].fg };
    }
  }
  return { bg: panels[0].bg, fg: panels[0].fg };
}

export function HorizontalWorld() {
  const { reducedMotion, scrollTo } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const smoothedProgressRef = useRef(0);

  const [isDesktop, setIsDesktop] = useState(true);
  const [isVertical, setIsVertical] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cursorLean, setCursorLean] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const mqShort = window.matchMedia("(max-height: 560px)");
    const mqLandscapePhone = window.matchMedia(
      "(orientation: landscape) and (max-height: 560px)"
    );
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");

    const update = () => {
      setIsDesktop(mqDesktop.matches);
      setCanHover(mqHover.matches);
      setIsVertical(
        reducedMotion || mqShort.matches || mqLandscapePhone.matches
      );
    };
    update();
    mqDesktop.addEventListener("change", update);
    mqShort.addEventListener("change", update);
    mqLandscapePhone.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    window.addEventListener("orientationchange", update);
    return () => {
      mqDesktop.removeEventListener("change", update);
      mqShort.removeEventListener("change", update);
      mqLandscapePhone.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [reducedMotion]);

  const panels = isDesktop ? DESKTOP_PANELS : MOBILE_PANELS;
  const totalVw = isDesktop ? PURPOSE_TOTAL_VW : 500;
  const maxTranslateVw = totalVw - 100;

  // Vertical-scroll -> horizontal world translation (smoothed on desktop, direct on mobile)
  useEffect(() => {
    if (isVertical || reducedMotion) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    let lastHeaderKey = "";

    const tick = () => {
      const el = wrapperRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));

        if (isDesktop) {
          // ~0.6s smooth scrub feel
          smoothedProgressRef.current +=
            (rawP - smoothedProgressRef.current) * 0.1;
          if (Math.abs(rawP - smoothedProgressRef.current) < 0.0004) {
            smoothedProgressRef.current = rawP;
          }
        } else {
          // Direct 1:1 tracking for mobile touch scrolling
          smoothedProgressRef.current = rawP;
        }

        const p = smoothedProgressRef.current;
        setProgress(p);

        // Update header --bg / --fg to match colour at screen centre while in section
        if (rect.top <= 40 && rect.bottom > 80) {
          const centerVw = p * maxTranslateVw + 50;
          const theme = getThemeAtCenter(centerVw, panels);
          const key = `${theme.bg}-${theme.fg}`;
          if (key !== lastHeaderKey) {
            lastHeaderKey = key;
            document.documentElement.style.setProperty("--bg", theme.bg);
            document.documentElement.style.setProperty("--fg", theme.fg);
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, isVertical, reducedMotion, maxTranslateVw, panels]);

  // Desktop cursor lean on Technology gold cursor (up to 12px)
  useEffect(() => {
    if (!canHover || !isDesktop || isVertical || reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setCursorLean({ x: nx * 12, y: ny * 12 });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [canHover, isDesktop, isVertical, reducedMotion]);

  // Focusing "Our Story" brings the closing panel smoothly into view
  const handleClosingFocus = useCallback(() => {
    if (isVertical || reducedMotion) return;
    const el = wrapperRef.current;
    if (!el) return;
    const targetTop = el.offsetTop + (el.offsetHeight - window.innerHeight);
    scrollTo(targetTop);
  }, [isVertical, reducedMotion, scrollTo]);

  // Continuous horizontal gradient across the whole world (plain fallback + oklab progressive enhancement)
  const continuousGradient = isDesktop
    ? "linear-gradient(90deg, #164E50 0%, #164E50 14%, #F7F2E9 21%, #F7F2E9 33%, #681F35 40%, #681F35 56%, #120D0B 63%, #120D0B 100%)"
    : "linear-gradient(90deg, #164E50 0%, #164E50 16%, #F7F2E9 24%, #F7F2E9 36%, #681F35 44%, #681F35 56%, #120D0B 64%, #120D0B 100%)";

  const translateVw = -(progress * maxTranslateVw);

  if (isVertical) {
    return (
      <section
        id="purpose"
        data-theme="teal"
        aria-label="Our purpose"
        className="w-full overflow-x-clip"
      >
        {panels.map((p) => (
          <PurposePanel
            key={p.id}
            id={p.id}
            widthVw={100}
            isDesktop={isDesktop}
            isVertical={true}
            reducedMotion={reducedMotion}
          />
        ))}
      </section>
    );
  }

  return (
    <section
      ref={wrapperRef}
      id="purpose"
      data-theme="teal"
      data-blend="off"
      aria-label="Our purpose"
      className="relative w-full overflow-x-clip bg-[#164E50]"
      style={{
        height: isDesktop
          ? SECTION_HEIGHTS.purpose.desktop
          : SECTION_HEIGHTS.purpose.mobile,
      }}
    >
      <div
        className="sticky top-0 w-full h-[100svh] overflow-hidden"
        style={{
          perspective: isDesktop ? "1600px" : "none",
        }}
      >
        {/* Wide horizontal moving world */}
        <div
          className="relative h-full flex will-change-transform"
          style={{
            width: `${totalVw}vw`,
            transform: `translate3d(${translateVw.toFixed(3)}vw, 0, 0)`,
            background: continuousGradient,
          }}
        >
          {/* Continuous single-path GoldLine SVG spanning the entire world */}
          <GoldLine
            progress={progress}
            isDesktop={isDesktop}
            reducedMotion={reducedMotion}
            cursorLean={cursorLean}
          />

          {/* 1.2× small foreground gold squares for subtle parallax depth (desktop) */}
          {isDesktop &&
            FOREGROUND_SQUARES.map((sq, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="pointer-events-none absolute z-30 bg-[#C8963E]/70"
                style={{
                  left: `${sq.leftVw}vw`,
                  top: sq.top,
                  width: `${sq.size}px`,
                  height: `${sq.size}px`,
                  transform: `translate3d(${(-(progress * 90)).toFixed(1)}px, 0, 0)`,
                }}
              />
            ))}

          {/* Five semantic panels */}
          {panels.map((p) => {
            const centerVw = progress * maxTranslateVw + 50;
            const panelCenter = p.startVw + p.widthVw / 2;
            const centerOffset = (panelCenter - centerVw) / 100;
            const dist = Math.abs(centerOffset);
            const visibility = Math.max(0, Math.min(1, 1 - (dist - 0.15) / 0.7));

            return (
              <PurposePanel
                key={p.id}
                id={p.id}
                widthVw={p.widthVw}
                isDesktop={isDesktop}
                isVertical={false}
                reducedMotion={reducedMotion}
                centerOffset={centerOffset}
                visibility={visibility}
                progress={progress}
                onClosingFocus={p.id === "closing" ? handleClosingFocus : undefined}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
