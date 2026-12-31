"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import { TriptychPanel, type PanelId } from "@/components/explore/TriptychPanel";
import { CursorLabel } from "@/components/explore/CursorLabel";

/** Slow ease-out on final degrees so the doors feel heavy */
function easeDoorHeavy(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3.4);
}

/**
 * Triptych + full scrubbed Section 3 (Explore) scroll choreography.
 * Uses pure CSS 3D transforms (zero WebGL canvas).
 */
export function Triptych() {
  const { reducedMotion, scrollVelocity, scrollTo } = useMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: -200, y: -200 });
  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isDesktop, setIsDesktop] = useState(true);
  const [canHover, setCanHover] = useState(false);
  const [nearScreen, setNearScreen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [velocityTilt, setVelocityTilt] = useState(0);
  const [activePanel, setActivePanel] = useState<PanelId | null>(null);
  const [hoveredPanel, setHoveredPanel] = useState<PanelId | null>(null);
  const [drift, setDrift] = useState({ x: 0, y: 0 });

  // Breakpoint: below 1024px uses vertical layout
  useEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setIsDesktop(mqDesktop.matches);
      setCanHover(mqHover.matches);
    };
    update();
    mqDesktop.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqDesktop.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, []);

  // Apply will-change only while near screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setNearScreen(entries[0]?.isIntersecting ?? false),
      { rootMargin: "200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scrubbed, fully reversible scroll progress (0 -> 1)
  useEffect(() => {
    if (reducedMotion) {
      setProgress(0.5);
      return;
    }

    let rafId = 0;
    let lastHeaderCream = false;
    let lastProgress = -1;
    let smoothedTilt = 0;

    const tick = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const p = Math.max(0, Math.min(1, -rect.top / scrollable));

        if (Math.abs(p - lastProgress) > 0.0008) {
          lastProgress = p;
          setProgress(p);
        }

        // Velocity tilt up to 1.5° on X axis when open on desktop
        if (isDesktop && p >= 0.45 && p <= 0.8) {
          const vel = scrollVelocity.current;
          const targetTilt = Math.max(-1.5, Math.min(1.5, vel * 0.055));
          smoothedTilt += (targetTilt - smoothedTilt) * 0.12;
          if (Math.abs(smoothedTilt) < 0.01) smoothedTilt = 0;
          setVelocityTilt(smoothedTilt);
        } else if (smoothedTilt !== 0) {
          smoothedTilt *= 0.85;
          if (Math.abs(smoothedTilt) < 0.01) smoothedTilt = 0;
          setVelocityTilt(smoothedTilt);
        }

        // Switch --bg / --fg to cream when Apparel cream fill reaches header
        if (rect.top <= 0 && rect.bottom > 0) {
          const isCream = p >= 0.92;
          if (isCream !== lastHeaderCream) {
            lastHeaderCream = isCream;
            document.documentElement.style.setProperty(
              "--bg",
              isCream ? "#F7F2E9" : "#681F35"
            );
            document.documentElement.style.setProperty(
              "--fg",
              isCream ? "#681F35" : "#F7F2E9"
            );
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, reducedMotion, scrollVelocity]);

  // Clear accordion when scrolled outside open range (45–80%)
  const accordionAllowed = reducedMotion || (progress >= 0.45 && progress <= 0.8);
  useEffect(() => {
    if (!accordionAllowed && activePanel !== null) {
      setActivePanel(null);
      setHoveredPanel(null);
    }
  }, [accordionAllowed, activePanel]);

  const handlePanelEnter = useCallback(
    (id: PanelId) => {
      if (!canHover || !isDesktop || !accordionAllowed) return;
      if (returnTimerRef.current) {
        clearTimeout(returnTimerRef.current);
        returnTimerRef.current = null;
      }
      setActivePanel(id);
      setHoveredPanel(id);
    },
    [canHover, isDesktop, accordionAllowed]
  );

  const handlePanelLeave = useCallback(() => {
    if (!canHover || !isDesktop) return;
    setHoveredPanel(null);
    returnTimerRef.current = setTimeout(() => {
      setActivePanel(null);
    }, 200);
  }, [canHover, isDesktop]);

  // Focusing by keyboard while closed scrolls the triptych smoothly to open state first
  const handlePanelFocus = useCallback(
    (id: PanelId) => {
      if (reducedMotion || !isDesktop) return;
      if (progress < 0.45 || progress > 0.8) {
        const el = sectionRef.current;
        if (el) {
          const targetTop =
            el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.52;
          scrollTo(targetTop);
        }
      }
      setActivePanel(id);
    },
    [isDesktop, progress, reducedMotion, scrollTo]
  );

  const handlePanelBlur = useCallback(() => {
    setActivePanel(null);
  }, []);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canHover || !isDesktop || reducedMotion) return;
    pointerRef.current.x = e.clientX;
    pointerRef.current.y = e.clientY;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    // Drift up to 12px opposite the cursor
    setDrift({ x: -nx * 12, y: -ny * 12 });
  };

  const handleLinkClick = (
    href: string,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (href.startsWith("/#")) {
      const id = href.slice(2);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        scrollTo(target, { offset: -64 });
      }
    }
  };

  // --- Desktop scroll curves ---
  // 0..10% closed, 10..45% doors open to flat, 45..80% open/still, 80..100% apparel exit to cream
  const openRaw = reducedMotion ? 1 : (progress - 0.1) / 0.35;
  const openEased = easeDoorHeavy(openRaw);
  const wingAngle = 180 * (1 - openEased); // 180° exact closed -> 0° exact flat
  const shadeOpacity = (1 - openEased) * 0.52;
  const wallpaperScale = 1 + (1 - openEased) * 0.12;
  const lightStripOpacity =
    progress < 0.08
      ? 0.65
      : progress < 0.45
        ? Math.max(0, (1 - openEased) * 0.85)
        : 0;
  const lightStripWidth = 2 + openEased * 44;

  // 80..100% exit curve
  const exitT = reducedMotion
    ? 0
    : Math.max(0, Math.min(1, (progress - 0.8) / 0.2));
  const exitEased = exitT * exitT * (3 - 2 * exitT);
  const entryLift = reducedMotion ? 0 : Math.max(0, 1 - progress / 0.12) * 80;

  // Only allow accordion flex-grow changes while completely open (45..80%)
  // When closed or opening/closing, force exact 1:2:1 (25%/50%/25%) so doors always cover 100%
  const isFlatOpen = reducedMotion || (openEased >= 0.999 && exitEased === 0);
  const effectiveActive = isFlatOpen ? activePanel : null;
  const getFlexGrow = (panel: PanelId) => {
    if (!effectiveActive) return panel === "wallpapers" ? 2 : 1;
    return effectiveActive === panel ? 3 : 1;
  };

  // --- Mobile scroll curves (vertical 3-panel fold) ---
  // 0..35% unfold, 35..80% cycle open panel (Wallpapers -> Accessories -> Apparel), 80..100% Apparel cream fill
  const mOpenT = reducedMotion ? 1 : easeDoorHeavy(progress / 0.35);
  const mWingAngle = 172 * (1 - mOpenT);
  const mActive: PanelId = reducedMotion
    ? "wallpapers"
    : progress < 0.5
      ? "wallpapers"
      : progress < 0.65
        ? "accessories"
        : "apparel";

  const cursorLabelText =
    hoveredPanel === "accessories" ? "Coming soon" : "Explore";

  return (
    <section
      ref={sectionRef}
      id="explore"
      data-theme="burgundy"
      data-blend="off"
      aria-label="Explore collections"
      className="relative w-full bg-[#681F35] text-[#F7F2E9]"
      style={{
        height: reducedMotion
          ? "auto"
          : isDesktop
            ? SECTION_HEIGHTS.explore.desktop
            : SECTION_HEIGHTS.explore.mobile,
      }}
    >
      <div
        className={`w-full overflow-hidden bg-[#681F35] ${
          reducedMotion
            ? "relative py-[64px]"
            : "sticky top-0 h-[100svh]"
        } flex flex-col justify-between px-[20px] min-[1024px]:px-[64px] pt-[76px] min-[1024px]:pt-[84px] pb-[28px] min-[1024px]:pb-[48px]`}
      >
        {/* Top headline — rises from mask on entry, slides right during exit */}
        <div
          className="overflow-hidden shrink-0"
          style={{
            transform: isDesktop
              ? `translate3d(${(exitEased * 420).toFixed(1)}px, 0, 0)`
              : "none",
            opacity: Math.max(0, 1 - exitEased * 1.4),
          }}
        >
          <h2
            className="font-headline font-normal text-[#F7F2E9] tracking-normal m-0 text-[40px] leading-[44px] min-[1024px]:text-[68px] min-[1024px]:leading-[76px] min-[1400px]:text-[80px] min-[1400px]:leading-[88px]"
            style={{
              transform: reducedMotion
                ? "none"
                : `translate3d(0, ${(Math.max(0, 1 - progress / 0.14) * 28).toFixed(1)}px, 0)`,
            }}
          >
            Discover what speaks to you.
          </h2>
        </div>

        {/* =======================================================
            DESKTOP (>= 1024px) — 1:2:1 CSS 3D Wing Triptych
            ======================================================= */}
        {isDesktop ? (
          <div
            onMouseMove={handleStageMouseMove}
            onMouseLeave={handlePanelLeave}
            className="w-full flex-1 flex items-center justify-center relative"
            style={{
              perspective: reducedMotion ? "none" : "1800px",
            }}
          >
            <div
              className="relative w-full max-w-[1312px] h-[540px] min-[1400px]:h-[600px] flex"
              style={{
                transformStyle: reducedMotion ? "flat" : "preserve-3d",
                transform: reducedMotion
                  ? "none"
                  : `translate3d(0, ${entryLift.toFixed(1)}px, 0) rotateX(${(isFlatOpen ? velocityTilt : 0).toFixed(2)}deg)`,
                willChange: nearScreen ? "transform" : "auto",
              }}
            >
              {/* Warm center light strip showing between the doors while closed/opening */}
              {lightStripOpacity > 0.01 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 z-30"
                  style={{
                    width: `${lightStripWidth.toFixed(1)}px`,
                    opacity: lightStripOpacity,
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(200,150,62,0.85) 50%, transparent 100%)",
                  }}
                />
              )}

              {/* LEFT WING — Apparel (hinged on its right edge) */}
              <div
                className="relative h-full z-20"
                style={{
                  flexGrow: exitEased > 0.01 ? 10 : getFlexGrow("apparel"),
                  flexShrink: 0,
                  flexBasis: 0,
                  transformOrigin: "right center",
                  transformStyle: reducedMotion ? "flat" : "preserve-3d",
                  transform: reducedMotion
                    ? "none"
                    : exitEased > 0.01
                      ? "translateZ(2px)"
                      : `rotateY(${wingAngle.toFixed(2)}deg)`,
                  transition:
                    isFlatOpen && !reducedMotion
                      ? "flex-grow 0.7s cubic-bezier(0.65, 0, 0.35, 1)"
                      : "none",
                }}
              >
                {/* Inner face (panel content) */}
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                >
                  <TriptychPanel
                    id="apparel"
                    active={effectiveActive === "apparel"}
                    isDesktop={true}
                    reducedMotion={reducedMotion}
                    drift={effectiveActive === "apparel" ? drift : { x: 0, y: 0 }}
                    expandProgress={exitEased}
                    onEnter={() => handlePanelEnter("apparel")}
                    onLeave={handlePanelLeave}
                    onFocus={() => handlePanelFocus("apparel")}
                    onBlur={handlePanelBlur}
                    onClick={(e) => handleLinkClick("/#apparel", e)}
                  />
                  {/* Angle shading overlay (no CSS drop shadow) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-black"
                    style={{ opacity: shadeOpacity }}
                  />
                </div>

                {/* Outer closed door face (#501729 + inset gold border, slight Z offset to prevent flicker) */}
                {!reducedMotion && (
                  <div
                    aria-hidden="true"
                    className="absolute -inset-x-[1px] inset-y-0 bg-[#501729] p-[16px]"
                    style={{
                      transform: "rotateY(180deg) translateZ(2px)",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="w-full h-full border border-[#C8963E]" />
                  </div>
                )}
              </div>

              {/* CENTRE PANEL — Wallpapers */}
              <div
                className="relative h-full z-10 overflow-hidden"
                style={{
                  flexGrow: exitEased > 0.01 ? 0.001 : getFlexGrow("wallpapers"),
                  flexShrink: 0,
                  flexBasis: 0,
                  opacity: Math.max(0, 1 - exitEased * 2),
                  transform:
                    exitEased > 0.01
                      ? `translate3d(${(exitEased * 480).toFixed(1)}px, 0, -2px)`
                      : "translateZ(-2px)",
                  transition:
                    isFlatOpen && !reducedMotion
                      ? "flex-grow 0.7s cubic-bezier(0.65, 0, 0.35, 1)"
                      : "none",
                }}
              >
                <TriptychPanel
                  id="wallpapers"
                  active={effectiveActive === "wallpapers"}
                  isDesktop={true}
                  reducedMotion={reducedMotion}
                  drift={effectiveActive === "wallpapers" ? drift : { x: 0, y: 0 }}
                  wallpaperScale={wallpaperScale}
                  onEnter={() => handlePanelEnter("wallpapers")}
                  onLeave={handlePanelLeave}
                  onFocus={() => handlePanelFocus("wallpapers")}
                  onBlur={handlePanelBlur}
                  onClick={(e) => handleLinkClick("/#wallpapers", e)}
                />
              </div>

              {/* RIGHT WING — Accessories (hinged on its left edge) */}
              <div
                className="relative h-full z-20"
                style={{
                  flexGrow: exitEased > 0.01 ? 0.001 : getFlexGrow("accessories"),
                  flexShrink: 0,
                  flexBasis: 0,
                  opacity: Math.max(0, 1 - exitEased * 2),
                  transformOrigin: "left center",
                  transformStyle: reducedMotion ? "flat" : "preserve-3d",
                  transform: reducedMotion
                    ? "none"
                    : exitEased > 0.01
                      ? `translate3d(${(exitEased * 560).toFixed(1)}px, 0, 0)`
                      : `rotateY(${(-wingAngle).toFixed(2)}deg)`,
                  transition:
                    isFlatOpen && !reducedMotion
                      ? "flex-grow 0.7s cubic-bezier(0.65, 0, 0.35, 1)"
                      : "none",
                }}
              >
                {/* Inner face */}
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                >
                  <TriptychPanel
                    id="accessories"
                    active={effectiveActive === "accessories"}
                    isDesktop={true}
                    reducedMotion={reducedMotion}
                    onEnter={() => handlePanelEnter("accessories")}
                    onLeave={handlePanelLeave}
                    onFocus={() => handlePanelFocus("accessories")}
                    onBlur={handlePanelBlur}
                    onClick={(e) => handleLinkClick("/#accessories", e)}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-black"
                    style={{ opacity: shadeOpacity }}
                  />
                </div>

                {/* Outer closed door face (#501729 + inset gold border, slight Z offset to prevent flicker) */}
                {!reducedMotion && (
                  <div
                    aria-hidden="true"
                    className="absolute -inset-x-[1px] inset-y-0 bg-[#501729] p-[16px]"
                    style={{
                      transform: "rotateY(180deg) translateZ(3px)",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="w-full h-full border border-[#C8963E]" />
                  </div>
                )}
              </div>
            </div>

            {/* Full-viewport cream exit veil (80–100% scroll) for seamless transition */}
            {exitEased > 0.01 && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-[5]"
                style={{
                  backgroundColor: "#F7F2E9",
                  opacity: Math.max(0, (exitEased - 0.55) / 0.45),
                }}
              />
            )}
          </div>
        ) : (
          /* =======================================================
             MOBILE & TABLET (< 1024px) — Vertical fold triptych
             ======================================================= */
          <div
            className="w-full flex-1 flex flex-col justify-center gap-0 mt-[16px]"
            style={{
              perspective: reducedMotion ? "none" : "1200px",
              transformStyle: reducedMotion ? "flat" : "preserve-3d",
            }}
          >
            {/* Top Panel: Apparel */}
            <div
              className="relative w-full overflow-hidden"
              style={{
                height:
                  exitEased > 0.05
                    ? "100%"
                    : mActive === "apparel"
                      ? "52%"
                      : "24%",
                transformOrigin: "bottom center",
                transform: reducedMotion
                  ? "none"
                  : `rotateX(${(-mWingAngle * 0.45).toFixed(1)}deg)`,
                transition: "height 0.45s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              <TriptychPanel
                id="apparel"
                active={mActive === "apparel"}
                isDesktop={false}
                reducedMotion={reducedMotion}
                expandProgress={exitEased}
                onClick={(e) => handleLinkClick("/#apparel", e)}
              />
            </div>

            {/* Middle Panel: Wallpapers */}
            <div
              className="relative w-full overflow-hidden"
              style={{
                height:
                  exitEased > 0.05
                    ? "0%"
                    : mActive === "wallpapers"
                      ? "52%"
                      : "24%",
                opacity: Math.max(0, 1 - exitEased * 2.2),
                transition: "height 0.45s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              <TriptychPanel
                id="wallpapers"
                active={mActive === "wallpapers"}
                isDesktop={false}
                reducedMotion={reducedMotion}
                onClick={(e) => handleLinkClick("/#wallpapers", e)}
              />
            </div>

            {/* Bottom Panel: Accessories */}
            <div
              className="relative w-full overflow-hidden"
              style={{
                height:
                  exitEased > 0.05
                    ? "0%"
                    : mActive === "accessories"
                      ? "52%"
                      : "24%",
                opacity: Math.max(0, 1 - exitEased * 2.2),
                transformOrigin: "top center",
                transform: reducedMotion
                  ? "none"
                  : `rotateX(${(mWingAngle * 0.45).toFixed(1)}deg)`,
                transition: "height 0.45s cubic-bezier(0.65, 0, 0.35, 1)",
              }}
            >
              <TriptychPanel
                id="accessories"
                active={mActive === "accessories"}
                isDesktop={false}
                reducedMotion={reducedMotion}
                onClick={(e) => handleLinkClick("/#accessories", e)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Desktop cursor-following label */}
      {isDesktop && canHover && !reducedMotion && (
        <CursorLabel
          visible={Boolean(hoveredPanel) && accordionAllowed}
          label={cursorLabelText}
          pointerRef={pointerRef}
        />
      )}
    </section>
  );
}
