"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Monstrance, MONSTRANCE_HOST_Y } from "@/components/hero/Monstrance";
import { LightBeams } from "@/components/hero/LightBeams";
import { PixelField } from "@/components/hero/PixelField";
import { createProceduralEnvironment } from "@/components/hero/monstranceMaterials";

interface HeroSceneContentProps {
  isMobile: boolean;
  isStacked: boolean;
  canHover: boolean;
  entranceRef: React.MutableRefObject<number>;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
  onLowPerf: () => void;
}

function HeroSceneContent({
  isMobile,
  isStacked,
  canHover,
  entranceRef,
  scrollRef,
  pointerRef,
  onReady,
  onLowPerf,
}: HeroSceneContentProps) {
  const { gl, scene, camera } = useThree();
  const keyLightRef = useRef<THREE.PointLight>(null);
  const smoothedLight = useRef(new THREE.Vector3(2.8, 2.2, 3.2));
  const smoothedCam = useRef(new THREE.Vector2(0, 0));
  const readyFiredRef = useRef(false);
  const lowFpsTimeRef = useRef(0);
  const lowPerfFiredRef = useRef(false);

  // Build small procedural PMREM environment once (no remote HDR file)
  useEffect(() => {
    const envTex = createProceduralEnvironment(gl);
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  // Base camera Z tuned so the entire monstrance (cross to base) sits cleanly below the header
  const baseZ = isStacked ? 9.2 : 8.55;
  const baseY = isStacked ? 0.15 : 0.38;

  useFrame((state, delta) => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    // Monitor FPS for low-performance fallback (<40fps for 2s)
    if (!lowPerfFiredRef.current && delta > 0) {
      const fps = 1 / delta;
      if (fps < 40) {
        lowFpsTimeRef.current += delta;
        if (lowFpsTimeRef.current >= 2.0) {
          lowPerfFiredRef.current = true;
          onLowPerf();
        }
      } else {
        lowFpsTimeRef.current = Math.max(0, lowFpsTimeRef.current - delta * 0.5);
      }
    }

    const t = state.clock.elapsedTime;
    const s = scrollRef.current;

    // 15% -> 50% scroll: camera moves forward until monstrance appears ~25% larger
    const zoomT = Math.max(0, Math.min(1, (s - 0.15) / 0.35));
    const easedZoom = zoomT * zoomT * (3 - 2 * zoomT);
    const targetZ = baseZ * (1 - easedZoom * 0.21);

    // Desktop cursor warm light + subtle parallax (max 0.15 units)
    if (canHover && !isMobile) {
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      const targetLightX = px * 3.4 + 0.8;
      const targetLightY = py * 2.4 + MONSTRANCE_HOST_Y + 0.6;
      smoothedLight.current.x += (targetLightX - smoothedLight.current.x) * 0.045;
      smoothedLight.current.y += (targetLightY - smoothedLight.current.y) * 0.045;

      const targetCamX = px * 0.14;
      const targetCamY = baseY + py * 0.09;
      smoothedCam.current.x += (targetCamX - smoothedCam.current.x) * 0.06;
      smoothedCam.current.y += (targetCamY - smoothedCam.current.y) * 0.06;
    } else {
      // Mobile: light sways slowly on its own (no gyroscope permission)
      smoothedLight.current.x = Math.sin(t * 0.38) * 2.1 + 0.6;
      smoothedLight.current.y = Math.cos(t * 0.27) * 1.1 + MONSTRANCE_HOST_Y + 0.8;
      smoothedCam.current.x = 0;
      smoothedCam.current.y = baseY;
    }

    if (keyLightRef.current) {
      keyLightRef.current.position.copy(smoothedLight.current);
      // Fade moving light gently after 85% scroll
      const fadeOut = s < 0.85 ? 1 : Math.max(0, 1 - (s - 0.85) / 0.1);
      keyLightRef.current.intensity = 22 * entranceRef.current * fadeOut;
    }

    camera.position.set(smoothedCam.current.x, smoothedCam.current.y, targetZ);
    camera.lookAt(0, baseY + 0.05, 0);
  });

  return (
    <>
      <color attach="background" args={["#120D0B"]} />
      <ambientLight intensity={0.14} color="#3a2518" />

      {/* Moving warm point light carrying specular reflections along gold */}
      <pointLight
        ref={keyLightRef}
        position={[2.8, 2.2, 3.2]}
        color="#FFE2AD"
        intensity={22}
        distance={14}
        decay={2}
      />

      {/* Quiet warm rim light from top-right with soft shadow mapping */}
      <directionalLight
        position={[4, 5, 2]}
        intensity={1.15}
        color="#F5D399"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />

      <LightBeams
        isMobile={isMobile}
        entranceRef={entranceRef}
        scrollRef={scrollRef}
      />

      <Monstrance entranceRef={entranceRef} scrollRef={scrollRef} />

      <PixelField
        isMobile={isMobile}
        entranceRef={entranceRef}
        scrollRef={scrollRef}
      />
    </>
  );
}

interface HeroSceneProps {
  isMobile: boolean;
  isStacked: boolean;
  canHover: boolean;
  paused: boolean;
  entranceRef: React.MutableRefObject<number>;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
  onLowPerf: () => void;
}

export function HeroScene({
  isMobile,
  isStacked,
  canHover,
  paused,
  entranceRef,
  scrollRef,
  pointerRef,
  onReady,
  onLowPerf,
}: HeroSceneProps) {
  return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, isStacked ? 0.15 : 0.38, isStacked ? 9.2 : 8.55], fov: 42, near: 0.1, far: 40 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="w-full h-full block"
    >
      <HeroSceneContent
        isMobile={isMobile}
        isStacked={isStacked}
        canHover={canHover}
        entranceRef={entranceRef}
        scrollRef={scrollRef}
        pointerRef={pointerRef}
        onReady={onReady}
        onLowPerf={onLowPerf}
      />
    </Canvas>
  );
}
