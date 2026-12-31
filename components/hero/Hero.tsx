"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import { MagneticButton } from "@/components/MagneticButton";

const HeroScene = dynamic(
  () => import("@/components/hero/HeroScene").then((m) => m.HeroScene),
  { ssr: false }
);

const BurgundyPixelOverlay = dynamic(
  () =>
    import("@/components/hero/BurgundyPixelOverlay").then(
      (m) => m.BurgundyPixelOverlay
    ),
  { ssr: false }
);

const HERO_SESSION_KEY = "aqutovox_hero_visited_v1";

function isWebGLSupported(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext("webgl2") || c.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function Hero() {
  const { reducedMotion, openingDone, scrollTo } = useMotion();

  const wrapperRef = useRef<HTMLElement>(null);
  const leftTextRef = useRef<HTMLDivElement>(null);
  const rightTextRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const fallbackFillRef = useRef<HTMLDivElement>(null);
  const finalBurgundyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const entranceRef = useRef(0);
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [isStacked, setIsStacked] = useState(false);
  const [isShort, setIsShort] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [lowPerf, setLowPerf] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);

  // Detect breakpoints & capabilities
  useEffect(() => {
    const mqStacked = window.matchMedia("(max-width: 1024px)");
    const mqShort = window.matchMedia("(max-height: 667px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setIsStacked(mqStacked.matches);
      setIsShort(mqShort.matches);
      setCanHover(mqHover.matches);
    };
    update();
    mqStacked.addEventListener("change", update);
    mqShort.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqStacked.removeEventListener("change", update);
      mqShort.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, []);

  // Enable WebGL canvas only after OpeningSequence has finished & disposed its canvas
  useEffect(() => {
    if (!openingDone || reducedMotion) return;
    if (!isWebGLSupported()) {
      setWebglOk(false);
      return;
    }
    setWebglOk(true);
  }, [openingDone, reducedMotion]);

  // Pause rendering when hero is off screen or tab is hidden
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.01 }
    );
    io.observe(el);

    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Track pointer for desktop warm light + subtle parallax
  useEffect(() => {
    if (!canHover || isStacked || reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [canHover, isStacked, reducedMotion]);

  // Entrance lighting & HTML choreography (starts after openingDone)
  useEffect(() => {
    if (reducedMotion) {
      entranceRef.current = 1;
      return;
    }
    if (!openingDone) return;

    let repeatVisit = false;
    try {
      repeatVisit = sessionStorage.getItem(HERO_SESSION_KEY) === "1";
      sessionStorage.setItem(HERO_SESSION_KEY, "1");
    } catch {
      repeatVisit = false;
    }

    const dur = repeatVisit ? 800 : 1200;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      // Cubic ease-out for lighting ramp
      entranceRef.current = 1 - Math.pow(1 - t, 3);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [openingDone, reducedMotion]);

  // Scrubbed & fully reversible scroll story
  useEffect(() => {
    if (reducedMotion) {
      scrollRef.current = 0;
      return;
    }

    let rafId = 0;
    let lastHeaderBurgundy = false;
    let lastControlsHidden = false;

    const update = () => {
      const wrapper = wrapperRef.current;
      if (wrapper) {
        const rect = wrapper.getBoundingClientRect();
        const scrollable = Math.max(1, wrapper.offsetHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
        scrollRef.current = progress;

        // 15% -> 50%: slide headline out + fade paragraph and buttons
        const outT = Math.max(0, Math.min(1, (progress - 0.15) / 0.35));
        const easedOut = outT * outT * (3 - 2 * outT);

        if (isStacked) {
          if (leftTextRef.current) {
            leftTextRef.current.style.transform = `translate3d(0, ${(-easedOut * 140).toFixed(1)}px, 0)`;
            leftTextRef.current.style.opacity = `${(1 - easedOut * 1.15).toFixed(3)}`;
          }
          if (rightTextRef.current) {
            rightTextRef.current.style.transform = `translate3d(0, ${(easedOut * 140).toFixed(1)}px, 0)`;
            rightTextRef.current.style.opacity = `${(1 - easedOut * 1.15).toFixed(3)}`;
          }
        } else {
          if (leftTextRef.current) {
            leftTextRef.current.style.transform = `translate3d(${(-easedOut * 480).toFixed(1)}px, 0, 0)`;
            leftTextRef.current.style.opacity = `${(1 - easedOut * 1.1).toFixed(3)}`;
          }
          if (rightTextRef.current) {
            rightTextRef.current.style.transform = `translate3d(${(easedOut * 480).toFixed(1)}px, 0, 0)`;
            rightTextRef.current.style.opacity = `${(1 - easedOut * 1.1).toFixed(3)}`;
          }
        }

        const fadeControls = Math.max(0, 1 - outT * 1.35);
        if (eyebrowRef.current) {
          eyebrowRef.current.style.opacity = fadeControls.toFixed(3);
        }
        if (copyRef.current) {
          copyRef.current.style.opacity = fadeControls.toFixed(3);
        }
        if (ctasRef.current) {
          ctasRef.current.style.opacity = fadeControls.toFixed(3);
          ctasRef.current.style.pointerEvents = fadeControls < 0.08 ? "none" : "auto";
        }

        const hideNow = fadeControls < 0.08;
        if (hideNow !== lastControlsHidden) {
          lastControlsHidden = hideNow;
          setControlsHidden(hideNow);
        }

        // Fallback simple burgundy crossfade if WebGL unavailable or low FPS
        if (fallbackFillRef.current) {
          const fillT = Math.max(0, Math.min(1, (progress - 0.45) / 0.48));
          fallbackFillRef.current.style.opacity = fillT.toFixed(3);
        }

        // 88% -> 95%: Guarantee plain solid burgundy #681F35 across entire viewport (incl. ultrawide)
        if (finalBurgundyRef.current) {
          const settleT = Math.max(0, Math.min(1, (progress - 0.86) / 0.08));
          finalBurgundyRef.current.style.opacity = settleT.toFixed(3);
        }

        // At 100%, disable pointer events on outgoing Hero stage so it never blocks Explore below
        if (stageRef.current) {
          stageRef.current.style.pointerEvents = progress >= 0.99 ? "none" : "auto";
        }

        // Switch --bg & header colour to burgundy when pixel fill reaches header
        const headerIsBurgundy = progress >= 0.78 && rect.bottom > 0;
        if (headerIsBurgundy !== lastHeaderBurgundy && rect.top <= 0) {
          lastHeaderBurgundy = headerIsBurgundy;
          document.documentElement.style.setProperty(
            "--bg",
            headerIsBurgundy ? "#681F35" : "#120D0B"
          );
          document.documentElement.style.setProperty("--fg", "#F7F2E9");
        }
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [isStacked, reducedMotion]);

  const handleReady = useCallback(() => setSceneReady(true), []);
  const handleLowPerf = useCallback(() => setLowPerf(true), []);

  const handleAnchor = (sectionId: string, e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(sectionId);
    if (el) {
      e.preventDefault();
      scrollTo(el, { offset: -64 });
    }
  };

  const showCanvas = webglOk && !lowPerf && !reducedMotion;

  return (
    <section
      ref={wrapperRef}
      data-theme="night"
      data-blend="off"
      aria-label="AQUTOVOX hero"
      className="relative w-full bg-[#120D0B]"
      style={{
        height: reducedMotion
          ? "100svh"
          : isStacked
            ? SECTION_HEIGHTS.hero.mobile
            : SECTION_HEIGHTS.hero.desktop,
      }}
    >
      {/* Sticky stage — 100svh tall so mobile browser bar never causes jumps */}
      <div
        ref={stageRef}
        className={`w-full h-[100svh] overflow-hidden bg-[#120D0B] ${
          reducedMotion ? "relative" : "sticky top-0"
        }`}
      >
        {/* Solid dark backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#120D0B]"
        />

        {/* Subtle poster layer (WebP can replace once approved & exported) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{
            opacity: showCanvas && sceneReady ? 0 : 1,
            transition: "opacity 0.55s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <img
            src="/images/aqutovox_symbol_white.png"
            alt=""
            className={`${
              isStacked
                ? isShort
                  ? "h-[200px]"
                  : "h-[280px]"
                : "h-[60vh] max-h-[600px]"
            } w-auto object-contain opacity-15`}
          />
        </div>

        {/* Dynamic Three.js 3D Monstrance, LightBeams, Dust & PixelField */}
        {showCanvas && (
          <div
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              opacity: sceneReady ? 1 : 0,
              transition: "opacity 0.55s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <HeroScene
              isMobile={isStacked}
              isStacked={isStacked}
              canHover={canHover}
              paused={!inView || tabHidden}
              entranceRef={entranceRef}
              scrollRef={scrollRef}
              pointerRef={pointerRef}
              onReady={handleReady}
              onLowPerf={handleLowPerf}
            />
          </div>
        )}

        {/* Full-screen GLSL burgundy pixel fill shader (45% -> 90% scroll) */}
        {showCanvas && (
          <BurgundyPixelOverlay scrollRef={scrollRef} isStacked={isStacked} />
        )}

        {/* Simple burgundy crossfade fallback when WebGL unavailable or low FPS */}
        {!showCanvas && !reducedMotion && (
          <div
            ref={fallbackFillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[#681F35]"
            style={{ opacity: 0 }}
          />
        )}

        {/* Solid burgundy handover layer (92-100%) matching Section 3 Explore first frame exactly */}
        {!reducedMotion && (
          <div
            ref={finalBurgundyRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[25] bg-[#681F35]"
            style={{ opacity: 0 }}
          />
        )}

        {/* ============================================================
            REAL HTML TYPOGRAPHY & CONTROLS ABOVE CANVAS (visible w/o JS)
            ============================================================ */}
        <div className="relative z-20 w-full h-full flex flex-col">
          {/* Desktop (>= 1025px) layout */}
          {!isStacked ? (
            <div className="relative w-full h-full">
              {/* Eyebrow + left half of real single <h1> */}
              <div
                ref={leftTextRef}
                className="absolute top-[48%] -translate-y-1/2 left-[64px] max-w-[33vw] will-change-transform"
              >
                <p
                  ref={eyebrowRef}
                  className="font-body text-[15px] leading-[22px] text-[#F7F2E9] mb-[12px] mt-0"
                >
                  A Voice Proclaiming Christ
                </p>
                <h1
                  className="font-headline font-normal text-[#F7F2E9] tracking-normal m-0 leading-[1.04]"
                  style={{ fontSize: "clamp(48px, min(6.1vw, 10.5svh), 120px)" }}
                >
                  <span className="sr-only">Faith meets creativity.</span>
                  <span aria-hidden="true" className="block overflow-hidden">
                    <span className="block">Faith meets</span>
                  </span>
                </h1>
              </div>

              {/* Right half visually paired with the same sentence */}
              <div
                ref={rightTextRef}
                aria-hidden="true"
                className="absolute top-[48%] -translate-y-1/2 right-[64px] max-w-[33vw] text-right will-change-transform"
              >
                <span
                  className="font-headline font-normal text-[#F7F2E9] tracking-normal block leading-[1.04]"
                  style={{ fontSize: "clamp(48px, min(6.1vw, 10.5svh), 120px)" }}
                >
                  creativity.
                </span>
              </div>

              {/* Bottom left paragraph */}
              <p
                ref={copyRef}
                className="absolute bottom-[48px] left-[64px] max-w-[380px] font-body text-[17px] leading-[1.6] text-[#F7F2E9] m-0"
              >
                Meaningful clothing, digital art and creative expressions inspired
                by faith and created with purpose.
              </p>

              {/* Bottom right CTAs */}
              <div
                ref={ctasRef}
                className="absolute bottom-[48px] right-[64px] flex items-center gap-[32px]"
              >
                <MagneticButton
                  href="/#apparel"
                  variant="cream"
                  tabIndex={controlsHidden ? -1 : undefined}
                  onClick={(e) => handleAnchor("apparel", e)}
                >
                  Explore collection
                </MagneticButton>
                <Link
                  href="/#wallpapers"
                  tabIndex={controlsHidden ? -1 : undefined}
                  onClick={(e) => handleAnchor("wallpapers", e)}
                  className="hero-underline-link"
                >
                  Digital art
                </Link>
              </div>
            </div>
          ) : (
            /* Mobile & Tablet stacked layout (<= 1024px) */
            <div className="w-full h-full px-[20px] pt-[96px] pb-[28px] flex flex-col items-center justify-between text-center">
              <div
                ref={leftTextRef}
                className="flex flex-col items-center will-change-transform"
              >
                <p
                  ref={eyebrowRef}
                  className="font-body text-[14px] leading-[20px] text-[#F7F2E9] mb-[6px] mt-0"
                >
                  A Voice Proclaiming Christ
                </p>
                <h1 className="font-headline font-normal text-[#F7F2E9] tracking-normal text-[48px] min-[390px]:text-[56px] leading-[1.05] m-0">
                  <span className="sr-only">Faith meets creativity.</span>
                  <span aria-hidden="true">Faith meets</span>
                </h1>
              </div>

              {/* Reserved open center window for the 3D monstrance */}
              <div
                aria-hidden="true"
                className={isShort ? "h-[190px] w-full shrink-0" : "flex-1 min-h-[240px] w-full"}
              />

              <div className="flex flex-col items-center">
                <div
                  ref={rightTextRef}
                  aria-hidden="true"
                  className="will-change-transform"
                >
                  <span className="font-headline font-normal text-[#F7F2E9] tracking-normal text-[48px] min-[390px]:text-[56px] leading-[1.05] block mb-[12px]">
                    creativity.
                  </span>
                </div>

                <p
                  ref={copyRef}
                  className="font-body text-[16px] leading-[1.5] text-[#F7F2E9] max-w-[330px] mt-0 mb-[18px]"
                >
                  Meaningful clothing, digital art and creative expressions
                  inspired by faith and created with purpose.
                </p>

                <div
                  ref={ctasRef}
                  className="flex items-center justify-center gap-[24px]"
                >
                  <MagneticButton
                    href="/#apparel"
                    variant="cream"
                    tabIndex={controlsHidden ? -1 : undefined}
                    onClick={(e) => handleAnchor("apparel", e)}
                  >
                    Explore collection
                  </MagneticButton>
                  <Link
                    href="/#wallpapers"
                    tabIndex={controlsHidden ? -1 : undefined}
                    onClick={(e) => handleAnchor("wallpapers", e)}
                    className="hero-underline-link"
                  >
                    Digital art
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
