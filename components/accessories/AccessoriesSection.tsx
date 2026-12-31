"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import { DetailCaption } from "@/components/accessories/DetailCaption";

const WordmarkScene = dynamic(
  () =>
    import("@/components/accessories/WordmarkScene").then(
      (m) => m.WordmarkScene
    ),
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

export function AccessoriesSection() {
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cursorTapRef = useRef(-10000);

  const [isMobile, setIsMobile] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [nearScreen, setNearScreen] = useState(false);
  const [inView, setInView] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [progress, setProgress] = useState(0);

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

  // Mount & dispose Three.js canvas based on proximity to viewport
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
      { rootMargin: "400px 0px" }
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

  // Scrubbed reversible scroll story
  useEffect(() => {
    if (reducedMotion) {
      scrollRef.current = 1;
      setProgress(1);
      return;
    }

    let rafId = 0;
    let lastP = -1;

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
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Track cursor for O2 cursor turn & letter hover
  useEffect(() => {
    if (!canHover || isMobile || reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [canHover, isMobile, reducedMotion]);

  const handleReady = useCallback(() => setSceneReady(true), []);

  const handleStageTap = () => {
    if (isMobile && progress >= 0.5 && progress <= 0.78) {
      cursorTapRef.current = performance.now();
    }
  };

  const showCanvas = nearScreen && webglOk && !reducedMotion;

  // Which single caption is visible?
  const showCapA = !reducedMotion && progress >= 0.12 && progress < 0.28;
  const showCapT = !reducedMotion && progress >= 0.34 && progress < 0.52;
  const showCapO = !reducedMotion && progress >= 0.58 && progress < 0.74;
  const showFinal = reducedMotion || progress >= 0.8;

  return (
    <section
      ref={wrapperRef}
      id="accessories"
      data-theme="mint"
      aria-label="Accessories"
      className="relative w-full bg-[#8DD8D0] text-[#681F35]"
      style={{
        height: reducedMotion
          ? "100svh"
          : isMobile
            ? SECTION_HEIGHTS.accessories.mobile
            : SECTION_HEIGHTS.accessories.desktop,
      }}
    >
      <div
        onClick={handleStageTap}
        className={`w-full overflow-hidden bg-[#8DD8D0] ${
          reducedMotion
            ? "relative h-[100svh]"
            : "sticky top-0 h-[100svh]"
        } flex flex-col justify-center`}
      >
        {/* Dynamically loaded transparent 3D extruded wordmark */}
        {showCanvas && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-10 pointer-events-auto"
            style={{
              opacity: sceneReady ? 1 : 0,
              transition: "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <WordmarkScene
              isMobile={isMobile}
              canHover={canHover}
              paused={!inView}
              scrollRef={scrollRef}
              pointerRef={pointerRef}
              cursorTapRef={cursorTapRef}
              onReady={handleReady}
            />
          </div>
        )}

        {/* Flat SVG wordmark fallback (reduced motion / no WebGL / initial load) */}
        {(!showCanvas || !sceneReady) && (
          <div className="relative z-10 w-full px-[20px] min-[1024px]:px-[64px] flex justify-center mb-[40px] min-[1024px]:mb-[72px]">
            <img
              src="/images/aqutovox_wordmark.svg"
              alt="AQUTOVOX"
              className="w-full max-w-[1312px] h-auto block object-contain select-none"
            />
          </div>
        )}

        {/* Scroll-story detail captions (only one visible at a time) */}
        <DetailCaption
          text="Small details."
          active={showCapA}
          isMobile={isMobile}
          align="right"
        />
        <DetailCaption
          text="Meaningful expressions."
          active={showCapT}
          isMobile={isMobile}
          align="right"
        />
        <DetailCaption
          text="Everyday pieces with a little more meaning."
          active={showCapO}
          isMobile={isMobile}
          align="left"
        />

        {/* Final headline & coming soon line (always in HTML from start) */}
        <div
          className={`z-20 w-full px-[20px] min-[1024px]:px-[64px] ${
            reducedMotion
              ? "relative"
              : "absolute bottom-[48px] min-[1024px]:bottom-[72px] left-0 right-0"
          }`}
          style={{
            opacity: showFinal ? 1 : 0,
            transform: showFinal
              ? "translate3d(0, 0, 0)"
              : "translate3d(0, 24px, 0)",
            transition: reducedMotion
              ? "none"
              : "opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <div className="w-full flex flex-col min-[1024px]:flex-row min-[1024px]:items-baseline min-[1024px]:justify-between gap-4 min-[1024px]:gap-12">
            <h2 className="font-headline font-normal text-[#681F35] m-0 tracking-normal text-[44px] leading-tight min-[1024px]:text-[64px] min-[1024px]:leading-none max-w-[310px] min-[1024px]:max-w-none">
              More than accessories.
            </h2>

            <p className="font-body text-[17px] min-[1024px]:text-[18px] leading-[26px] min-[1024px]:leading-[28px] text-[#681F35] max-w-[320px] m-0">
              Everyday pieces with a little more meaning.
              <br />
              <strong className="font-bold">Accessories are coming soon.</strong>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
