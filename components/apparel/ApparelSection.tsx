"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useMotion } from "@/components/MotionProvider";
import { SECTION_HEIGHTS } from "@/lib/siteConfig";
import {
  FEATURED_CARLO_PRODUCT,
  type ApparelProduct,
  type ShirtColour,
  type ShirtSize,
} from "@/lib/order";
import { APPAREL_ASSETS } from "@/lib/apparelAssets";
import { OrderPanel } from "@/components/apparel/OrderPanel";

const ShirtScene = dynamic(
  () => import("@/components/apparel/ShirtScene").then((m) => m.ShirtScene),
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

interface ApparelSectionProps {
  products?: ApparelProduct[];
  queryFailed?: boolean;
  onRetry?: () => void;
}

export function ApparelSection({
  products = [FEATURED_CARLO_PRODUCT],
  queryFailed = false,
  onRetry,
}: ApparelSectionProps) {
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [isMobile, setIsMobile] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [nearScreen, setNearScreen] = useState(false);
  const [inView, setInView] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [progress, setProgress] = useState(0);

  // Ordering state (default Cream, no size selected initially)
  const [colour, setColour] = useState<ShirtColour>("Cream");
  const [size, setSize] = useState<ShirtSize | null>(null);
  const [themeOrigin, setThemeOrigin] = useState({ x: 720, y: 450 });
  const isDark = colour === "Black";

  const featured = products[0];
  const extras = products.slice(1);

  // Breakpoint & capability detection (<1024px uses mobile layout)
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

  // Mount Three.js canvas only near Section 4
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const nearIo = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearScreen(true);
          if (!reducedMotion && isWebGLSupported()) {
            setWebglOk(true);
          }
        }
      },
      { rootMargin: "350px 0px" }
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

  // Scrubbed reversible scroll progress
  useEffect(() => {
    if (reducedMotion) {
      scrollRef.current = 0.9;
      setProgress(0.9);
      return;
    }

    let rafId = 0;
    let lastP = -1;
    let lastThemeApplied = "";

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

        // Keep header readable on whichever Apparel theme is active
        if (rect.top <= 40 && rect.bottom > 80) {
          const wantTheme = isDark ? "burgundy" : "cream";
          if (wantTheme !== lastThemeApplied) {
            lastThemeApplied = wantTheme;
            document.documentElement.style.setProperty(
              "--bg",
              isDark ? "#681F35" : "#F7F2E9"
            );
            document.documentElement.style.setProperty(
              "--fg",
              isDark ? "#F7F2E9" : "#681F35"
            );
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, isDark]);

  // Pointer tracking for desktop order turn & layer parallax
  useEffect(() => {
    if (!canHover || isMobile || reducedMotion) return;
    const onMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [canHover, isMobile, reducedMotion]);

  const handleColourChange = useCallback(
    (next: ShirtColour, origin?: { x: number; y: number }) => {
      if (origin) setThemeOrigin(origin);
      setColour(next);
      // Clear size if unavailable in the new colour
      const unavail = featured?.unavailableSizes?.[next] ?? [];
      if (size && unavail.includes(size)) {
        setSize(null);
      }
    },
    [featured, size]
  );

  const handleReady = useCallback(() => setSceneReady(true), []);

  // Scroll-phase visibility helpers
  const headlineOpacity = reducedMotion
    ? 1
    : Math.max(0, 1 - Math.max(0, (progress - 0.28) / 0.16));
  const headlineY = reducedMotion
    ? 0
    : Math.max(0, 1 - progress / 0.14) * 32 - Math.max(0, progress - 0.12) * 80;

  const storyVisible =
    !reducedMotion &&
    (isMobile ? progress >= 0.3 && progress <= 0.88 : progress >= 0.32 && progress <= 0.68);
  const orderOpenDesktop = reducedMotion || progress >= 0.74;

  const showCanvas = nearScreen && webglOk && !reducedMotion;

  if (queryFailed || !featured) {
    return (
      <section
        id="apparel"
        data-theme="cream"
        className="w-full min-h-[60vh] bg-[#F7F2E9] text-[#681F35] flex flex-col items-center justify-center px-[20px] gap-5"
      >
        <p className="font-body text-[18px] leading-[28px] m-0">
          Could not load this product.
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="h-[48px] px-6 border border-[#681F35] bg-transparent text-[#681F35] font-body text-[15px] cursor-pointer hover:bg-[#681F35] hover:text-[#F7F2E9] transition-colors"
          >
            Try again
          </button>
        )}
      </section>
    );
  }

  return (
    <>
      <section
        ref={wrapperRef}
        id="apparel"
        data-theme={isDark ? "burgundy" : "cream"}
        aria-label="Apparel exhibition"
        className="relative w-full overflow-x-clip"
        style={{
          backgroundColor: "#F7F2E9",
          color: isDark ? "#F7F2E9" : "#681F35",
          height: reducedMotion
            ? "auto"
            : isMobile
              ? SECTION_HEIGHTS.apparel.mobile
              : SECTION_HEIGHTS.apparel.desktop,
        }}
      >
        {/* Burgundy theme circular clip-path reveal from exact click origin (0.8s) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#681F35]"
          style={{
            clipPath: isDark
              ? `circle(160% at ${themeOrigin.x}px ${themeOrigin.y}px)`
              : `circle(0% at ${themeOrigin.x}px ${themeOrigin.y}px)`,
            transition: reducedMotion
              ? "opacity 0.2s ease"
              : "clip-path 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />

        {/* Desktop anchor for #order when order panel is open */}
        {!isMobile && !reducedMotion && (
          <div
            id="order"
            aria-hidden="true"
            className="pointer-events-none absolute left-0 w-px h-px"
            style={{ top: "82%" }}
          />
        )}

        {/* Sticky exhibition stage (100svh) */}
        <div
          className={`relative z-10 w-full ${
            reducedMotion
              ? "min-h-screen py-[80px]"
              : "sticky top-0 h-[100svh]"
          } overflow-hidden flex flex-col justify-center`}
        >
          {/* Full-width background headline behind the shirt */}
          <div
            className={`absolute inset-x-0 z-10 px-[20px] min-[1024px]:px-[64px] pointer-events-none flex justify-center ${
              isMobile ? "top-[18%]" : "top-1/2 -translate-y-1/2"
            }`}
            style={{
              opacity: headlineOpacity,
              transform: isMobile
                ? `translate3d(0, ${headlineY.toFixed(1)}px, 0)`
                : `translate3d(0, calc(-50% + ${headlineY.toFixed(1)}px), 0)`,
            }}
          >
            <h2
              className={`font-headline font-normal text-center m-0 tracking-[-0.01em] select-none ${
                isDark ? "text-[#F7F2E9]" : "text-[#681F35]"
              } ${
                isMobile
                  ? "text-[52px] leading-[1.02]"
                  : "whitespace-nowrap leading-none"
              }`}
              style={
                isMobile
                  ? undefined
                  : { fontSize: "clamp(64px, min(11.4vw, 18svh), 176px)" }
              }
            >
              Wear your faith.
            </h2>
          </div>

          {/* 3D R3F Shirt & Layered Artwork Canvas */}
          {showCanvas && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 pointer-events-none"
              style={{
                opacity: sceneReady ? 1 : 0,
                transition: "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <ShirtScene
                isMobile={isMobile}
                canHover={canHover}
                isDark={isDark}
                paused={!inView}
                scrollRef={scrollRef}
                pointerRef={pointerRef}
                onReady={handleReady}
              />
            </div>
          )}

          {/* Static fallback (uses centralized APPAREL_ASSETS for both Cream and Black) */}
          {(!showCanvas || !sceneReady) && (
            <div
              aria-label={`Oversized ${colour.toLowerCase()} T-shirt with St. Carlo Acutis artwork`}
              className={`z-20 flex flex-col items-center justify-center ${
                reducedMotion
                  ? "relative mb-6"
                  : "absolute inset-0 pointer-events-none"
              }`}
            >
              <div
                className={`relative flex items-center justify-center ${
                  isMobile ? "h-[360px]" : "h-[580px]"
                }`}
              >
                <img
                  src={isDark ? APPAREL_ASSETS.shirts.Black : APPAREL_ASSETS.shirts.Cream}
                  alt={`${featured.name} oversized ${colour.toLowerCase()} T-shirt front view`}
                  className="h-full w-auto object-contain block"
                />
                <img
                  src={APPAREL_ASSETS.layers.halo}
                  alt=""
                  className="absolute left-1/2 -translate-x-1/2 top-[22%] w-[28%] h-auto object-contain"
                />
                <img
                  src={
                    isDark
                      ? APPAREL_ASSETS.layers.portrait.Black
                      : APPAREL_ASSETS.layers.portrait.Cream
                  }
                  alt="St. Carlo Acutis artwork"
                  className="absolute left-1/2 -translate-x-1/2 top-[22%] w-[28%] h-auto object-contain"
                />
                <img
                  src={APPAREL_ASSETS.layers.orbit}
                  alt=""
                  className="absolute left-1/2 -translate-x-1/2 top-[22%] w-[28%] h-auto object-contain"
                />
              </div>
              {!isMobile && (
                <p
                  className={`mt-4 font-body text-[13px] leading-[18px] m-0 ${
                    isDark ? "text-[#F7F2E9]/75" : "text-[#5F5851]"
                  }`}
                >
                  Design preview
                </p>
              )}
            </div>
          )}

          {/* Desktop "Design preview" caption under the 3D shirt in order state */}
          {!isMobile && showCanvas && sceneReady && orderOpenDesktop && (
            <p
              className={`absolute z-30 left-[22%] bottom-[44px] font-body text-[13px] leading-[18px] m-0 pointer-events-none ${
                isDark ? "text-[#F7F2E9]/75" : "text-[#5F5851]"
              }`}
            >
              Design preview
            </p>
          )}

          {/* St. Carlo story sentence (appears during exploded layers phase) */}
          <div
            className={`absolute z-30 pointer-events-none ${
              isMobile
                ? "bottom-[36px] inset-x-[20px] text-center"
                : "right-[64px] top-1/2 -translate-y-1/2 max-w-[400px]"
            }`}
            style={{
              opacity: storyVisible ? 1 : 0,
              transform: isMobile
                ? `translate3d(0, ${storyVisible ? "0" : "14"}px, 0)`
                : `translate3d(0, calc(-50% + ${storyVisible ? "0" : "14"}px), 0)`,
              transition: reducedMotion
                ? "none"
                : "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <p
              className={`font-headline font-normal m-0 ${
                isDark ? "text-[#F7F2E9]" : "text-[#681F35]"
              } ${
                isMobile
                  ? "text-[22px] leading-[1.35]"
                  : "text-[28px] leading-snug"
              }`}
            >
              Inspired by the witness of St. Carlo Acutis and his example of using
              technology in service of Christ.
            </p>
          </div>

          {/* Desktop Order Panel (slides in from right at 74–84% scroll, bounded safely for short laptops) */}
          {!isMobile && (
            <div
              className="absolute z-30 right-[64px] top-1/2 w-full max-w-[440px] max-h-[calc(100svh-112px)] overflow-y-auto pt-4"
              style={{
                opacity: orderOpenDesktop ? 1 : 0,
                pointerEvents: orderOpenDesktop ? "auto" : "none",
                transform: `translate3d(${orderOpenDesktop ? "0" : "48"}px, -50%, 0)`,
                transition: reducedMotion
                  ? "opacity 0.2s ease"
                  : "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              <OrderPanel
                product={featured}
                colour={colour}
                onColourChange={handleColourChange}
                size={size}
                onSizeChange={setSize}
                isDark={isDark}
              />
            </div>
          )}
        </div>
      </section>

      {/* Mobile Order Panel in normal page flow outside sticky stage */}
      {(isMobile || reducedMotion) && (
        <div
          id="order"
          className={`relative z-20 w-full px-[20px] pt-[12px] pb-[48px] flex flex-col items-center transition-colors duration-500 ${
            isDark
              ? "bg-[#681F35] text-[#F7F2E9]"
              : "bg-[#F7F2E9] text-[#681F35]"
          }`}
        >
          <p
            className={`font-body text-[13px] leading-[18px] mb-6 mt-0 ${
              isDark ? "text-[#F7F2E9]/70" : "text-[#5F5851]"
            }`}
          >
            Design preview
          </p>
          <OrderPanel
            product={featured}
            colour={colour}
            onColourChange={handleColourChange}
            size={size}
            onSizeChange={setSize}
            isDark={isDark}
            isMobile={true}
          />
        </div>
      )}

      {/* Optional extra products row when query returns more than 1 product */}
      {extras.length > 0 && (
        <div
          className={`w-full py-[48px] px-[20px] min-[1024px]:px-[64px] ${
            isDark ? "bg-[#681F35] text-[#F7F2E9]" : "bg-[#F7F2E9] text-[#681F35]"
          }`}
        >
          <div className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4">
            {extras.map((item) => (
              <div
                key={item.id}
                className="shrink-0 w-[260px] snap-start flex flex-col gap-2"
              >
                {item.images.Cream && (
                  <img
                    src={item.images.Cream}
                    alt={item.name}
                    className="w-full h-[300px] object-contain"
                  />
                )}
                <p className="font-headline text-[24px] m-0">{item.name}</p>
                <p className="font-body text-[16px] m-0">
                  {item.currencySymbol}
                  {item.price}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
