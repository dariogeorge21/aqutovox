"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { useMotion } from "@/components/MotionProvider";

interface MagneticButtonProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function MagneticButton({
  href,
  children,
  className = "",
  onClick,
}: MagneticButtonProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { reducedMotion } = useMotion();
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || !canHover) return;
    const el = ref.current;
    if (!el) return;

    const maxOffset = 6;
    const radius = 80;
    let rafId = 0;

    const onMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);

        // Distance from button border rather than just center for wide buttons
        const closestX = Math.max(rect.left, Math.min(e.clientX, rect.right));
        const closestY = Math.max(rect.top, Math.min(e.clientY, rect.bottom));
        const edgeDist = Math.hypot(e.clientX - closestX, e.clientY - closestY);

        if (edgeDist < radius && dist > 0) {
          const strength = 1 - edgeDist / radius;
          const tx = (dx / dist) * maxOffset * strength;
          const ty = (dy / dist) * maxOffset * strength;
          el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        } else {
          el.style.transform = "translate3d(0px, 0px, 0)";
        }
      });
    };

    const onMouseLeave = () => {
      cancelAnimationFrame(rafId);
      el.style.transform = "translate3d(0px, 0px, 0)";
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseleave", onMouseLeave);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
      el.style.transform = "";
    };
  }, [reducedMotion, canHover]);

  return (
    <Link
      ref={ref}
      href={href}
      onClick={onClick}
      data-component-id="button-primary"
      data-component-type="button"
      data-component-variant="primary"
      className={`magnetic-btn ${className}`}
    >
      <svg
        aria-hidden="true"
        className="magnetic-btn-outline"
        viewBox="0 0 140 48"
        preserveAspectRatio="none"
      >
        <rect x="0.75" y="0.75" width="138.5" height="46.5" />
      </svg>
      <span>{children}</span>
    </Link>
  );
}
