"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/MotionProvider";

interface ProgressRayProps {
  /** Whether the header is currently hidden (if so, ray stays pinned to top: 0) */
  headerHidden: boolean;
  /** Desktop vs mobile square count */
  isDesktop: boolean;
}

const DESKTOP_SQUARES = [
  { size: 5, baseBottom: 0, baseLeft: 4 },
  { size: 4, baseBottom: 6, baseLeft: 13 },
  { size: 4, baseBottom: 1, baseLeft: 22 },
  { size: 3, baseBottom: 8, baseLeft: 32 },
  { size: 3, baseBottom: 2, baseLeft: 42 },
  { size: 2, baseBottom: 6, baseLeft: 54 },
  { size: 2, baseBottom: 1, baseLeft: 66 },
];

const MOBILE_SQUARES = [
  { size: 5, baseBottom: 0, baseLeft: 4 },
  { size: 4, baseBottom: 5, baseLeft: 13 },
  { size: 3, baseBottom: 1, baseLeft: 22 },
  { size: 2, baseBottom: 6, baseLeft: 31 },
];

export function ProgressRay({ headerHidden, isDesktop }: ProgressRayProps) {
  const lineRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const squareRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const { reducedMotion, scrollVelocity } = useMotion();

  const squares = isDesktop ? DESKTOP_SQUARES : MOBILE_SQUARES;

  useEffect(() => {
    let rafId = 0;
    let currentSpread = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();

    const update = () => {
      const now = performance.now();
      const dt = Math.max(now - lastTime, 1);
      const scrollY = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const rawProgress = docHeight > 0 ? scrollY / docHeight : 0;
      const progress = Math.max(0, Math.min(1, rawProgress));

      // Keep a subtle 0.04 minimum only visually? No, Stitch shows 30% static mockup;
      // real page progress uses scaleX driven by actual scroll progress (0 -> 1).
      if (lineRef.current) {
        lineRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      if (tipRef.current) {
        tipRef.current.style.transform = `translate3d(${(progress * 100).toFixed(2)}%, 0, 0)`;
      }

      if (!reducedMotion) {
        const nativeVel = Math.abs((scrollY - lastScrollY) / dt) * 16;
        const lenisVel = Math.abs(scrollVelocity.current);
        const speed = Math.max(lenisVel, nativeVel);
        const targetSpread = Math.min(speed * 1.4, 24);
        currentSpread += (targetSpread - currentSpread) * 0.14;
        if (currentSpread < 0.05) currentSpread = 0;

        // As reader nears the end of the page (92% -> 100%), loose squares join the line one by one
        const joinT = Math.max(0, Math.min(1, (progress - 0.92) / 0.08));
        squareRefs.current.forEach((sq, i) => {
          if (!sq) return;
          const threshold = i / Math.max(1, squares.length);
          const localJoin = Math.max(0, Math.min(1, (joinT - threshold * 0.5) / 0.5));
          const xPush = currentSpread * (0.35 + i * 0.22) * (1 - localJoin);
          const yPush =
            currentSpread * (i % 2 === 0 ? -0.32 : 0.18) * (headerHidden ? -1 : 1) * (1 - localJoin);
          sq.style.transform = `translate3d(${xPush.toFixed(2)}px, ${yPush.toFixed(2)}px, 0)`;
          sq.style.opacity = `${(1 - localJoin).toFixed(3)}`;
        });
      }

      lastScrollY = scrollY;
      lastTime = now;
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, scrollVelocity, headerHidden]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none left-0 w-full z-50 ${
        headerHidden ? "fixed top-0 h-[2px]" : "absolute bottom-0 h-[14px]"
      }`}
    >
      {/* 2px gold progress line using scaleX */}
      <div
        ref={lineRef}
        className={`w-full h-[2px] bg-[#C8963E] origin-left ${
          headerHidden ? "" : "absolute bottom-0 left-0"
        }`}
        style={{ transform: "scaleX(0)" }}
      />

      {/* Tip container carrying the scattering squares */}
      {!reducedMotion && (
        <div
          ref={tipRef}
          className={`absolute left-0 w-full ${
            headerHidden ? "top-0 h-[12px]" : "bottom-0 h-[14px]"
          }`}
          style={{ transform: "translate3d(0%, 0, 0)" }}
        >
          <div className="relative h-full">
            {squares.map((sq, i) => (
              <span
                key={i}
                ref={(el) => {
                  squareRefs.current[i] = el;
                }}
                className="absolute bg-[#C8963E] will-change-transform"
                style={{
                  width: `${sq.size}px`,
                  height: `${sq.size}px`,
                  left: `${sq.baseLeft}px`,
                  ...(headerHidden
                    ? { top: `${Math.max(0, sq.baseBottom)}px` }
                    : { bottom: `${sq.baseBottom}px` }),
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
