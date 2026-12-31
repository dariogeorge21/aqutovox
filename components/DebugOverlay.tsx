"use client";

import { useEffect, useState } from "react";
import { useCanvasManager } from "@/components/CanvasManager";
import { useMotion } from "@/components/MotionProvider";

/**
 * Development-only overlay opened with ?debug=1.
 * Shows current section, progress %, --bg, --fg, viewport, DPR, and active scene.
 */
export function DebugOverlay() {
  const { activeScene, quality } = useCanvasManager();
  const { reducedMotion } = useMotion();
  const [enabled, setEnabled] = useState(false);
  const [info, setInfo] = useState({
    section: "hero",
    progress: 0,
    bg: "#120D0B",
    fg: "#F7F2E9",
    vw: 0,
    vh: 0,
    dpr: 1,
    bp: "desktop",
  });

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("debug") !== "1") return;
    setEnabled(true);

    let rafId = 0;
    const update = () => {
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>("main section")
      );
      let active = "top";
      let prog = 0;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        if (r.top <= window.innerHeight * 0.45 && r.bottom >= window.innerHeight * 0.25) {
          active = s.id || s.getAttribute("aria-label") || "section";
          const scrollable = Math.max(1, s.offsetHeight - window.innerHeight);
          prog = Math.max(0, Math.min(100, Math.round((-r.top / scrollable) * 100)));
          break;
        }
      }
      const cs = getComputedStyle(document.documentElement);
      setInfo({
        section: active,
        progress: prog,
        bg: cs.getPropertyValue("--bg").trim() || "—",
        fg: cs.getPropertyValue("--fg").trim() || "—",
        vw: window.innerWidth,
        vh: window.innerHeight,
        dpr: window.devicePixelRatio || 1,
        bp: window.innerWidth >= 1024 ? "desktop" : "mobile",
      });
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (process.env.NODE_ENV !== "development" || !enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-3 left-3 z-[999] bg-[#120D0B]/92 text-[#F7F2E9] border border-[#C8963E] px-3 py-2 font-mono text-[11px] leading-[1.45] pointer-events-none"
    >
      <div>section: <strong>{info.section}</strong> ({info.progress}%)</div>
      <div>--bg: {info.bg} | --fg: {info.fg}</div>
      <div>viewport: {info.vw}x{info.vh} @{info.dpr}x ({info.bp})</div>
      <div>scene: {activeScene || "none"} | quality: {quality} | reduced: {String(reducedMotion)}</div>
    </div>
  );
}
