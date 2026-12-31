"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { NavItem } from "@/lib/navigation";
import { useMotion } from "@/components/MotionProvider";

const NavPreviewShader = dynamic(
  () => import("@/components/NavPreviewShader").then((m) => m.NavPreviewShader),
  { ssr: false }
);

interface NavPreviewProps {
  item: NavItem | null;
  isOpen: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onNavigate?: (item: NavItem, e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function NavPreview({
  item,
  isOpen,
  onMouseEnter,
  onMouseLeave,
  onNavigate,
}: NavPreviewProps) {
  const { reducedMotion } = useMotion();
  const [shaderReady, setShaderReady] = useState(false);
  const [shaderFailed, setShaderFailed] = useState(false);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [drift, setDrift] = useState({ x: 0, y: 0 });
  const lastItemRef = useRef<NavItem | null>(null);

  if (item) {
    lastItemRef.current = item;
  }
  const activeItem = item ?? lastItemRef.current;

  useEffect(() => {
    if (isOpen && !hasOpenedOnce) {
      setHasOpenedOnce(true);
    }
  }, [isOpen, hasOpenedOnce]);

  useEffect(() => {
    setImageLoaded(false);
  }, [activeItem?.id]);

  const handleReady = useCallback(() => setShaderReady(true), []);
  const handleError = useCallback(() => setShaderFailed(true), []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !activeItem?.image) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    // Drift up to 10px opposite the cursor
    setDrift({ x: -nx * 10, y: -ny * 10 });
  };

  const handleMouseLeaveInner = () => {
    setDrift({ x: 0, y: 0 });
    onMouseLeave();
  };

  const useShader =
    hasOpenedOnce &&
    !reducedMotion &&
    !shaderFailed &&
    Boolean(activeItem?.image);

  return (
    <div
      aria-hidden="true"
      onMouseEnter={onMouseEnter}
      onMouseLeave={handleMouseLeaveInner}
      onMouseMove={handleMouseMove}
      className="w-full overflow-hidden"
      style={{
        position: "absolute",
        top: "100%",
        left: 0,
        zIndex: 40,
        pointerEvents: isOpen ? "auto" : "none",
        clipPath: isOpen ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)",
        opacity: isOpen ? 1 : 0,
        backdropFilter: isOpen ? "blur(16px) saturate(130%)" : "none",
        WebkitBackdropFilter: isOpen ? "blur(16px) saturate(130%)" : "none",
        transition: reducedMotion
          ? "opacity 0.2s ease"
          : "clip-path 0.5s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease, backdrop-filter 0.35s ease",
      }}
    >
      {activeItem && (
        <Link
          href={activeItem.href}
          tabIndex={-1}
          onClick={(e) => onNavigate?.(activeItem, e)}
          className="w-full h-[420px] bg-[#681F35] grid grid-cols-12 no-underline block"
        >
          {/* Left 5 columns: Display title + tagline */}
          <div className="col-span-5 pl-[64px] pr-6 flex flex-col justify-center gap-[16px]">
            <div
              key={activeItem.id}
              className="font-headline text-[76px] leading-[84px] min-[1400px]:text-[96px] min-[1400px]:leading-[104px] text-[#F7F2E9] tracking-normal font-normal"
              style={{
                transition: "opacity 0.25s ease",
              }}
            >
              {activeItem.label}
            </div>
            <p className="font-body text-[18px] leading-[28px] text-[#F7F2E9] tracking-normal font-normal m-0">
              {activeItem.tagline}
            </p>
          </div>

          {/* Right 7 columns: artwork, placeholder, or solid type-only burgundy field */}
          <div className="col-span-7 h-[420px] relative overflow-hidden bg-[#521729]">
            {activeItem.image ? (
              <>
                {/* Solid tonal placeholder while image loads */}
                <div
                  className="absolute inset-0 bg-[#4A1424]"
                  style={{
                    opacity: imageLoaded || shaderReady ? 0 : 1,
                    transition: "opacity 0.3s ease",
                  }}
                />

                {/* CSS image layer with drift (also acts as fallback before shader mounts or if WebGL fails) */}
                <img
                  key={activeItem.image}
                  src={activeItem.image}
                  alt=""
                  onLoad={() => setImageLoaded(true)}
                  className={`absolute inset-0 w-full h-full object-cover ${
                    !useShader ? "preview-fallback-enter" : ""
                  }`}
                  style={{
                    opacity:
                      imageLoaded && (!useShader || !shaderReady) ? 1 : 0,
                    transform: reducedMotion
                      ? "none"
                      : `translate3d(${drift.x.toFixed(1)}px, ${drift.y.toFixed(1)}px, 0) scale(1.04)`,
                    transition: "opacity 0.35s ease, transform 0.25s ease-out",
                  }}
                />

                {/* Dynamic square-pixel dissolve WebGL shader */}
                {useShader && (
                  <div
                    className="absolute inset-0 w-full h-full"
                    style={{
                      opacity: shaderReady ? 1 : 0,
                      transition: "opacity 0.25s ease",
                    }}
                  >
                    <NavPreviewShader
                      imageSrc={activeItem.image}
                      driftX={drift.x * 0.002}
                      driftY={-drift.y * 0.002}
                      onReady={handleReady}
                      onError={handleError}
                    />
                  </div>
                )}
              </>
            ) : activeItem.id === "apparel" ? (
              /* Tonal placeholder when CArlo artwork file is not yet provided */
              <div className="absolute inset-0 bg-[#4A1424] flex items-center justify-center">
                <span className="sr-only">Apparel artwork placeholder</span>
              </div>
            ) : null}
          </div>
        </Link>
      )}
    </div>
  );
}
