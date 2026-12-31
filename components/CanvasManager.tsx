"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

export type SceneId =
  | "opening"
  | "hero"
  | "nav-preview"
  | "shirt"
  | "accessories"
  | "wallpapers"
  | "dawn";

export type QualityLevel = "full" | "reduced" | "still";

interface CanvasManagerValue {
  activeScene: SceneId | null;
  requestScene: (id: SceneId) => void;
  releaseScene: (id: SceneId) => void;
  quality: QualityLevel;
  contextLost: boolean;
  reportContextLost: () => void;
}

const CanvasManagerContext = createContext<CanvasManagerValue>({
  activeScene: null,
  requestScene: () => {},
  releaseScene: () => {},
  quality: "full",
  contextLost: false,
  reportContextLost: () => {},
});

export function useCanvasManager() {
  return useContext(CanvasManagerContext);
}

/**
 * Single Canvas Manager ensuring at most ONE WebGL scene renders at a time,
 * choosing quality level ("full" | "reduced" | "still") from device signals,
 * and recovering gracefully from a lost WebGL context.
 */
export function CanvasManagerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeScene, setActiveScene] = useState<SceneId | null>(null);
  const [quality, setQuality] = useState<QualityLevel>("full");
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mqReduced.matches) {
      setQuality("still");
      return;
    }

    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    if (nav.connection?.saveData) {
      setQuality("still");
      return;
    }

    const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
    const lowCores =
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4;
    if (lowMem) {
      setQuality("still");
    } else if (lowCores) {
      setQuality("reduced");
    }
  }, []);

  const requestScene = useCallback((id: SceneId) => {
    setActiveScene(id);
  }, []);

  const releaseScene = useCallback((id: SceneId) => {
    setActiveScene((prev) => (prev === id ? null : prev));
  }, []);

  const reportContextLost = useCallback(() => {
    setContextLost(true);
    setQuality("still");
  }, []);

  return (
    <CanvasManagerContext.Provider
      value={{
        activeScene,
        requestScene,
        releaseScene,
        quality,
        contextLost,
        reportContextLost,
      }}
    >
      {children}
    </CanvasManagerContext.Provider>
  );
}
