"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import { ClosingMessage } from "@/components/footer/ClosingMessage";
import { APPAREL_ASSETS } from "@/lib/apparelAssets";

const DawnScene = dynamic(
  () => import("@/components/footer/DawnScene").then((m) => m.DawnScene),
  { ssr: false }
);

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

export function ClosingSection() {
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [isMobile, setIsMobile] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [nearScreen, setNearScreen] = useState(false);
  const [inView, setInView] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [orbitDrift, setOrbitDrift] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 1023px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setIsMobile(mqMobile.matches);
      setCanHover(mqHover.matches);
    };
    update();
    mqMobile.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqMobile.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, []);

  // Mount & dispose canvas when near/far off screen
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const nearIo = new IntersectionObserver(
      (entries) => {
        const near = entries[0]?.isIntersecting ?? false;
        setNearScreen(near);
        if (near && !reducedMotion && isWebGLSupported()) {
          setWebglOk(true);
        }
      },
      { rootMargin: "450px 0px" }
    );
    nearIo.observe(el);

    const viewIo = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.01 }
    );
    viewIo.observe(el);

    return () => {
      nearIo.disconnect();
      viewIo.disconnect();
    };
  }, [reducedMotion]);

  // Scrubbed reversible scroll progress + header colour matching actual dawn colour behind header
  useEffect(() => {
    if (reducedMotion) {
      scrollRef.current = 1;
      setProgress(1);
      return;
    }

    let rafId = 0;
    let lastP = -1;
    let lastHeaderMode = "";

    const tick = () => {
      const el = wrapperRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const p = Math.max(0, Math.min(1, -rect.top / scrollable));
        scrollRef.current = p;

        if (Math.abs(p - lastP) > 0.0008) {
          lastP = p;
          setProgress(p);
        }

        // Update header --bg / --fg from the colour actually behind the header
        if (rect.top <= 40 && rect.bottom > 80) {
          const isCreamTop = p >= 0.48;
          const mode = isCreamTop ? "cream" : "burgundy";
          if (mode !== lastHeaderMode) {
            lastHeaderMode = mode;
            document.documentElement.style.setProperty(
              "--bg",
              isCreamTop ? "#F7F2E9" : "#681F35"
            );
            document.documentElement.style.setProperty(
              "--fg",
              isCreamTop ? "#681F35" : "#F7F2E9"
            );
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Track cursor for particle brighten + subtle <=6px orbit drift
  useEffect(() => {
    if (!canHover || isMobile || reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = -((e.clientY / window.innerHeight - 0.5) * 2);
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
      setOrbitDrift({ x: nx * 5, y: -ny * 4 });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [canHover, isMobile, reducedMotion]);

  const handleReady = useCallback(() => setSceneReady(true), []);

  // Sunrise vertical blend (0%: burgundy #681F35, 5->55%: cream rises, 55%+: plain cream #F7F2E9)
  const dawnT = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, (progress - 0.05) / 0.5));
  const creamAlpha = Math.min(1, Math.max(0, dawnT));

  // Crossfade to real artwork image (50% -> 62%)
  const artworkOpacity = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, (progress - 0.5) / 0.12));

  const showCanvas = nearScreen && webglOk && !reducedMotion && progress < 0.72;

  return (
    <section
      ref={wrapperRef}
      data-theme="dawn"
      data-blend="off"
      aria-label="Closing scene"
      className="relative w-full bg-[#F7F2E9]"
      style={{
        height: reducedMotion
          ? "100svh"
          : isMobile
            ? SECTION_HEIGHTS.closing.mobile
            : SECTION_HEIGHTS.closing.desktop,
      }}
    >
      <div
        className={`w-full overflow-hidden ${
          reducedMotion
            ? "relative h-[100svh] bg-[#F7F2E9]"
            : "sticky top-0 h-[100svh]"
        } flex flex-col justify-center`}
      >
        {/* Burgundy base -> rising warm cream sunrise layer (zero sun/orb/flare) */}
        {!reducedMotion && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, #681F35 0%, #833B4B 28%, #A86B6B 52%, #D4AE9C 76%, #F7F2E9 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#F7F2E9]"
              style={{ opacity: creamAlpha }}
            />
            {/* Ultra-fine static grain to prevent colour banding */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage:
                  "radial-gradient(#120D0B 0.6px, transparent 0.6px)",
                backgroundSize: "6px 6px",
              }}
            />
          </>
        )}

        {/* Content layout: desktop 12-col (portrait left, message right), mobile stacked */}
        <div className="relative z-10 w-full h-full px-[20px] min-[1024px]:px-[64px] grid grid-cols-1 min-[1024px]:grid-cols-12 items-center gap-8 min-[1024px]:gap-12 pt-[64px]">
          {/* Portrait slot */}
          <div className="min-[1024px]:col-span-6 relative flex items-center justify-center h-[42vh] min-[1024px]:h-[74vh]">
            {/* Particle portrait canvas (disposed after crossfade or when far off screen) */}
            {showCanvas && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  opacity: sceneReady ? 1 : 0,
                  transition: "opacity 0.35s ease",
                }}
              >
                <DawnScene
                  isMobile={isMobile}
                  canHover={canHover}
                  paused={!inView}
                  scrollRef={scrollRef}
                  pointerRef={pointerRef}
                  onReady={handleReady}
                />
              </div>
            )}

            {/* Real St. Carlo artwork image (final face is always the original artwork) */}
            <div
              className="relative h-full aspect-[637/1055] pointer-events-none select-none"
              style={{
                opacity: artworkOpacity,
              }}
            >
              <img
                src={APPAREL_ASSETS.layers.halo}
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
              />
              <img
                src={APPAREL_ASSETS.layers.portrait.Cream}
                alt="Illustration of St. Carlo Acutis with a gold halo."
                className="absolute inset-0 w-full h-full object-contain"
              />
              <img
                src={APPAREL_ASSETS.layers.orbit}
                alt=""
                className="absolute inset-0 w-full h-full object-contain"
                style={{
                  transform: reducedMotion
                    ? "none"
                    : `translate3d(${orbitDrift.x.toFixed(1)}px, ${orbitDrift.y.toFixed(1)}px, 0)`,
                  transition: "transform 0.35s ease-out",
                }}
              />
            </div>
          </div>

          {/* Closing message */}
          <div className="min-[1024px]:col-span-6 flex items-center justify-center min-[1024px]:justify-start">
            <ClosingMessage
              progress={progress}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
