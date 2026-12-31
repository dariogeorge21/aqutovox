"use client";

import { useEffect, useRef } from "react";

interface CursorLabelProps {
  visible: boolean;
  label: string;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}

/**
 * 76px flat burgundy square following the cursor with light damping over panels.
 * Always aria-hidden and pointer-events: none; keeps the native cursor visible.
 */
export function CursorLabel({ visible, label, pointerRef }: CursorLabelProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: -200, y: -200 });

  useEffect(() => {
    if (!visible) return;
    let rafId = 0;

    const tick = () => {
      const target = pointerRef.current;
      // Light damping toward pointer
      posRef.current.x += (target.x - posRef.current.x) * 0.16;
      posRef.current.y += (target.y - posRef.current.y) * 0.16;
      if (boxRef.current) {
        boxRef.current.style.transform = `translate3d(${(posRef.current.x - 38).toFixed(1)}px, ${(posRef.current.y - 38).toFixed(1)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, pointerRef]);

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[60] w-[76px] h-[76px] bg-[#681F35] text-[#F7F2E9] flex items-center justify-center text-center px-1.5 select-none"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        willChange: visible ? "transform, opacity" : "auto",
      }}
    >
      <span className="font-body text-[13px] leading-[15px] font-normal tracking-normal">
        {label}
      </span>
    </div>
  );
}
