"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useMotion } from "@/components/MotionProvider";

gsap.registerPlugin(Flip);

const SESSION_KEY = "aqutovox_opening_played_v1";

const OpeningScene = dynamic(
  () => import("@/components/OpeningScene").then((m) => m.OpeningScene),
  { ssr: false }
);

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

interface OpeningSequenceProps {
  onFinished?: () => void;
}

export function OpeningSequence({ onFinished }: OpeningSequenceProps) {
  const { markOpeningDone } = useMotion();
  const [active, setActive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [phase, setPhase] = useState<"scene" | "flip" | "done">("scene");
  const overlayRef = useRef<HTMLDivElement>(null);
  const centerLogoRef = useRef<HTMLImageElement>(null);
  const readyRef = useRef(false);
  const skippedRef = useRef(false);
  const finishOnceRef = useRef(false);

  const finishOpening = useCallback(() => {
    if (finishOnceRef.current) return;
    finishOnceRef.current = true;
    skippedRef.current = true;

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage may be blocked in private/restricted contexts
    }

    // Reveal header elements with 12px rise and 0.05s stagger
    const headerItems = document.querySelectorAll<HTMLElement>("[data-opening-reveal]");
    if (headerItems.length > 0) {
      gsap.fromTo(
        headerItems,
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }
      );
    }

    setPhase("done");
    setActive(false);
    markOpeningDone();
    onFinished?.();
  }, [onFinished, markOpeningDone]);

  useEffect(() => {
    // Check reduced motion first
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      markOpeningDone();
      onFinished?.();
      return;
    }

    // Check sessionStorage wrapped in try/catch
    let played = false;
    try {
      played = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      played = false;
    }
    if (played) {
      markOpeningDone();
      onFinished?.();
      return;
    }

    // Check WebGL availability
    if (!isWebGLAvailable()) {
      markOpeningDone();
      onFinished?.();
      return;
    }

    setIsMobile(window.innerWidth <= 1024);
    setActive(true);

    // Not ready within 0.8s -> skip to finished header
    const readyTimeout = setTimeout(() => {
      if (!readyRef.current && !finishOnceRef.current) {
        finishOpening();
      }
    }, 800);

    // Hard cap: never exceed 2.5s
    const maxTimeout = setTimeout(() => {
      if (!finishOnceRef.current) {
        finishOpening();
      }
    }, 2500);

    // Any click, key or scroll skips it immediately
    const handleSkip = () => finishOpening();
    window.addEventListener("pointerdown", handleSkip, { once: true, passive: true });
    window.addEventListener("keydown", handleSkip, { once: true });
    window.addEventListener("wheel", handleSkip, { once: true, passive: true });
    window.addEventListener("touchmove", handleSkip, { once: true, passive: true });

    return () => {
      clearTimeout(readyTimeout);
      clearTimeout(maxTimeout);
      window.removeEventListener("pointerdown", handleSkip);
      window.removeEventListener("keydown", handleSkip);
      window.removeEventListener("wheel", handleSkip);
      window.removeEventListener("touchmove", handleSkip);
    };
  }, [finishOpening, onFinished]);

  const handleReady = useCallback(() => {
    readyRef.current = true;
  }, []);

  const handlePhaseComplete = useCallback(() => {
    if (skippedRef.current || finishOnceRef.current) return;
    setPhase("flip");

    // 1.3 -> 2.0s: crossfade to DOM logo, GSAP Flip to header position, fade overlay
    requestAnimationFrame(() => {
      const centerEl = centerLogoRef.current;
      const targetEl = document.querySelector<HTMLElement>("[data-header-logo-target]");
      const overlayEl = overlayRef.current;

      if (centerEl && targetEl && overlayEl) {
        const targetRect = targetEl.getBoundingClientRect();
        const centerRect = centerEl.getBoundingClientRect();

        const dx = targetRect.left + targetRect.width / 2 - (centerRect.left + centerRect.width / 2);
        const dy = targetRect.top + targetRect.height / 2 - (centerRect.top + centerRect.height / 2);
        const scale = targetRect.height / Math.max(centerRect.height, 1);

        // Register Flip state before transforming
        const state = Flip.getState(centerEl);
        gsap.set(centerEl, { x: dx, y: dy, scale });

        const tl = gsap.timeline({
          onComplete: () => finishOpening(),
        });

        tl.add(
          Flip.from(state, {
            duration: 0.65,
            ease: "power3.inOut",
          }),
          0
        );

        tl.to(
          overlayEl,
          {
            opacity: 0,
            duration: 0.5,
            ease: "power2.out",
          },
          0.18
        );
      } else {
        finishOpening();
      }
    });
  }, [finishOpening]);

  if (!active || phase === "done") return null;

  return (
    <div
      ref={overlayRef}
      data-testid="opening-sequence"
      aria-hidden="true"
      className="fixed inset-0 z-[150] bg-[#120D0B] flex items-center justify-center overflow-hidden"
    >
      {/* Dynamic R3F 3D Canvas */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          opacity: phase === "flip" ? 0 : 1,
          transition: "opacity 0.2s ease",
        }}
      >
        <OpeningScene
          isMobile={isMobile}
          onReady={handleReady}
          onPhaseComplete={handlePhaseComplete}
          onError={finishOpening}
        />
      </div>

      {/* DOM logo crossfade target for GSAP Flip into header */}
      <img
        ref={centerLogoRef}
        src="/images/aqutovox_symbol_white.png"
        alt=""
        className="relative z-10 h-[56vh] max-h-[420px] w-auto object-contain pointer-events-none select-none"
        style={{
          opacity: phase === "flip" ? 1 : 0,
          transition: "opacity 0.18s ease",
          transformOrigin: "center center",
        }}
      />
    </div>
  );
}
