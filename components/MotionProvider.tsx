"use client";

import { useEffect, useRef, createContext, useContext, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { THEME_COLORS } from "@/lib/navigation";

gsap.registerPlugin(ScrollTrigger);

interface MotionContextValue {
  lenis: Lenis | null;
  reducedMotion: boolean;
  openingDone: boolean;
  markOpeningDone: () => void;
  scrollVelocity: React.MutableRefObject<number>;
  scrollTo: (target: string | number | HTMLElement, options?: { offset?: number; immediate?: boolean }) => void;
}

const MotionContext = createContext<MotionContextValue>({
  lenis: null,
  reducedMotion: false,
  openingDone: false,
  markOpeningDone: () => {},
  scrollVelocity: { current: 0 },
  scrollTo: () => {},
});

export function useMotion() {
  return useContext(MotionContext);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(lum1: number, lum2: number): number {
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function pickBetterFg(bgRgb: [number, number, number], fgA: string, fgB: string): string {
  const bgLum = relativeLuminance(bgRgb);
  const cA = contrastRatio(bgLum, relativeLuminance(hexToRgb(fgA)));
  const cB = contrastRatio(bgLum, relativeLuminance(hexToRgb(fgB)));
  return cA >= cB ? fgA : fgB;
}

function lerpRgb(a: string, b: string, t: number): [number, number, number] {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return [
    Math.round(ar + (br - ar) * t),
    Math.round(ag + (bg - ag) * t),
    Math.round(ab + (bb - ab) * t),
  ];
}

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [openingDone, setOpeningDone] = useState(false);
  const scrollVelocityRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);
  const markOpeningDone = () => setOpeningDone(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateReduced = () => setReducedMotion(mq.matches);
    updateReduced();
    mq.addEventListener("change", updateReduced);
    return () => mq.removeEventListener("change", updateReduced);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      setLenisInstance(null);

      // Still track native scroll velocity minimally as 0 for ProgressRay
      scrollVelocityRef.current = 0;
      return;
    }

    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      // Keep native touch scrolling on mobile
      syncTouch: false,
      touchMultiplier: isTouch ? 1 : 1,
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    const onLenisScroll = (e: { velocity?: number }) => {
      scrollVelocityRef.current = typeof e.velocity === "number" ? e.velocity : 0;
      ScrollTrigger.update();
    };

    lenis.on("scroll", onLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, [reducedMotion]);

  // Refresh ScrollTrigger cleanly after webfonts load, resize, or orientation change
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("resize", refresh);
    window.addEventListener("orientationchange", refresh);
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(refresh).catch(() => {});
    }
    return () => {
      window.removeEventListener("resize", refresh);
      window.removeEventListener("orientationchange", refresh);
    };
  }, []);

  // Colour blending across [data-theme] sections
  useEffect(() => {
    const root = document.documentElement;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-theme]")
    );

    if (sections.length === 0) return;

    const firstThemeName = sections[0].dataset.theme || "night";
    const firstTheme = THEME_COLORS[firstThemeName] || THEME_COLORS.night;
    root.style.setProperty("--bg", firstTheme.bg);
    root.style.setProperty("--fg", firstTheme.fg);

    if (reducedMotion || sections.length < 2) {
      // Discrete switch on reduced motion
      const triggers = sections.map((section) => {
        const themeName = section.dataset.theme || "night";
        const theme = THEME_COLORS[themeName] || THEME_COLORS.night;
        return ScrollTrigger.create({
          trigger: section,
          start: "top center",
          end: "bottom center",
          onEnter: () => {
            root.style.setProperty("--bg", theme.bg);
            root.style.setProperty("--fg", theme.fg);
          },
          onEnterBack: () => {
            root.style.setProperty("--bg", theme.bg);
            root.style.setProperty("--fg", theme.fg);
          },
        });
      });
      return () => triggers.forEach((t) => t.kill());
    }

    const triggers: ScrollTrigger[] = [];

    for (let i = 1; i < sections.length; i++) {
      const prev = sections[i - 1];
      const curr = sections[i];
      // Disable default colour blend when outgoing boundary opts out (e.g., hero/explore shader transitions)
      if (prev.dataset.blend === "off") {
        continue;
      }
      const t = ScrollTrigger.create({
        trigger: curr,
        start: "top 95%",
        end: "top 25%",
        scrub: true,
        onUpdate: (self) => {
          // Read live data-theme so dynamic theme switches (e.g. Apparel Black -> Burgundy) blend accurately
          const fromTheme =
            THEME_COLORS[prev.dataset.theme || "night"] || THEME_COLORS.night;
          const toTheme =
            THEME_COLORS[curr.dataset.theme || "night"] || THEME_COLORS.night;
          const progress = self.progress;
          const blended = lerpColor(fromTheme.bg, toTheme.bg, progress);
          const rgb = lerpRgb(fromTheme.bg, toTheme.bg, progress);
          const fg = pickBetterFg(rgb, fromTheme.fg, toTheme.fg);
          root.style.setProperty("--bg", blended);
          root.style.setProperty("--fg", fg);
        },
      });
      triggers.push(t);
    }

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [reducedMotion]);

  const scrollTo = (
    target: string | number | HTMLElement,
    options?: { offset?: number; immediate?: boolean }
  ) => {
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(target, {
        offset: options?.offset ?? 0,
        immediate: options?.immediate ?? false,
      });
    } else {
      if (typeof target === "number") {
        window.scrollTo({
          top: target,
          behavior: options?.immediate || reducedMotion ? "auto" : "smooth",
        });
      } else {
        const el =
          typeof target === "string" ? document.querySelector(target) : target;
        if (el) {
          el.scrollIntoView({
            behavior: options?.immediate || reducedMotion ? "auto" : "smooth",
          });
        }
      }
    }
  };

  return (
    <MotionContext.Provider
      value={{
        lenis: lenisInstance,
        reducedMotion,
        openingDone,
        markOpeningDone,
        scrollVelocity: scrollVelocityRef,
        scrollTo,
      }}
    >
      {children}
    </MotionContext.Provider>
  );
}
