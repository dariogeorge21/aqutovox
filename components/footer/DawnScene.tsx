"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface PortraitPoint {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  sz: number;
  isGold: boolean;
  startAt: number; // order: halo first -> shoulders/hair -> face
  isEarly: boolean;
}

interface DawnParticlesProps {
  points: PortraitPoint[];
  squareSize: number;
  isMobile: boolean;
  canHover: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
}

function DawnParticles({
  points,
  squareSize,
  isMobile,
  canHover,
  scrollRef,
  pointerRef,
  onReady,
}: DawnParticlesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { camera } = useThree();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const readyFiredRef = useRef(false);

  const geo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(squareSize * 0.58, 0);
    g.scale(0.95, 1.2, 0.95);
    return g;
  }, [squareSize]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: new THREE.Color("#C8963E"),
        emissiveIntensity: 0.35,
        metalness: 0.72,
        roughness: 0.28,
        clearcoat: 0.4,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const cream = new THREE.Color("#F7F2E9");
    const gold = new THREE.Color("#C8963E");
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      dummy.position.set(p.sx, p.sy, p.sz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tempColor.copy(p.isGold ? gold : cream);
      mesh.setColorAt(i, tempColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [points, dummy, tempColor, geo, mat, onReady]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const s = scrollRef.current;
    // Stop updating expensive instances once crossfade completes
    if (s > 0.65) {
      mat.opacity = 0;
      return;
    }

    // 50 -> 62% crossfade out into the real artwork image
    const fadeOut = s < 0.5 ? 1 : Math.max(0, 1 - (s - 0.5) / 0.12);
    mat.opacity = fadeOut;

    // Gentle forward camera ease on desktop only
    if (!isMobile) {
      const camT = Math.min(1, s / 0.55);
      camera.position.z = 5.9 - camT * 0.35;
    }

    const goldLight = new THREE.Color("#C8963E");
    const creamLight = new THREE.Color("#F7F2E9");
    const inkBlack = new THREE.Color("#1A1412");
    const darkenT = Math.max(0, Math.min(1, (s - 0.18) / 0.36));

    const px = canHover && !isMobile ? pointerRef.current.x * 2.2 : 99;
    const py = canHover && !isMobile ? pointerRef.current.y * 2.2 : 99;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      // Early ~40 points appear in 0..12%; rest gather 12..50% ordered halo -> shoulders/hair -> face
      const localT = p.isEarly
        ? Math.max(0, Math.min(1, s / 0.18))
        : Math.max(0, Math.min(1, (s - p.startAt) / 0.24));
      const eased = 1 - Math.pow(1 - localT, 3);

      const x = p.sx + (p.tx - p.sx) * eased;
      const y = p.sy + (p.ty - p.sy) * eased;
      const z = p.sz * (1 - eased);

      dummy.position.set(x, y, z);
      const scale = localT <= 0.01 ? 0 : 0.65 + eased * 0.35;
      dummy.scale.set(scale, scale, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Colour shift: warm gold/cream light -> artwork's own black & gold as dawn brightens
      if (p.isGold) {
        tempColor.copy(goldLight);
      } else {
        tempColor.copy(creamLight).lerp(inkBlack, darkenT);
      }

      // Desktop proximity brighten (never moves points away from cursor)
      if (canHover && !isMobile && localT > 0.2) {
        const d = Math.hypot(x - px, y - py);
        if (d < 0.65) {
          tempColor.lerp(creamLight, (1 - d / 0.65) * 0.35);
        }
      }
      mesh.setColorAt(i, tempColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <ambientLight intensity={0.85} color="#fff7ea" />
      <directionalLight position={[-3, 5, 4]} intensity={1.15} color="#ffe7bf" />
      <instancedMesh
        ref={meshRef}
        args={[geo, mat, points.length]}
        frustumCulled={false}
      />
    </group>
  );
}

interface DawnSceneProps {
  isMobile: boolean;
  canHover: boolean;
  paused: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
}

export function DawnScene({
  isMobile,
  canHover,
  paused,
  scrollRef,
  pointerRef,
  onReady,
}: DawnSceneProps) {
  const [data, setData] = useState<{
    points: PortraitPoint[];
    squareSize: number;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "/images/explore/carlo_artwork.png";

    img.onload = () => {
      if (cancelled) return;
      const maxPts = isMobile ? 3000 : 9000;
      const sampleH = isMobile ? 120 : 210;
      const aspect = img.width / img.height;
      const sampleW = Math.round(sampleH * aspect);

      const off = document.createElement("canvas");
      off.width = sampleW;
      off.height = sampleH;
      const ctx = off.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data;

      const worldH = isMobile ? 2.85 : 3.55;
      const worldW = worldH * aspect;

      const candidates: PortraitPoint[] = [];
      for (let py = 0; py < sampleH; py++) {
        for (let px = 0; px < sampleW; px++) {
          const i = (py * sampleW + px) * 4;
          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];
          const a = imgData[i + 3];
          if (a < 120) continue;

          // Weight more heavily toward dark ink & gold lines so portrait reads crisply
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const isGold = r - b > 36 && r > 95 && g > 65;
          if (!isGold && lum > 220 && Math.random() > 0.18) continue;

          const nx = px / sampleW;
          const ny = py / sampleH;
          const tx = (nx - 0.5) * worldW;
          const ty = (0.5 - ny) * worldH;

          // Order: halo first (gold & top), then shoulders & hair, then face
          const isFaceBox = nx > 0.34 && nx < 0.66 && ny > 0.36 && ny < 0.62;
          let startAt = 0.2;
          if (isGold || ny < 0.25) {
            startAt = 0.08 + Math.random() * 0.08;
          } else if (isFaceBox && !isGold) {
            startAt = 0.28 + Math.random() * 0.08;
          } else {
            startAt = 0.16 + Math.random() * 0.09;
          }

          // Start within ~15% width of final place at slightly different Z depth
          candidates.push({
            tx,
            ty,
            sx: tx + (Math.random() - 0.5) * 0.52,
            sy: ty + (Math.random() - 0.5) * 0.52 - 0.18,
            sz: (Math.random() - 0.5) * 0.9,
            isGold,
            startAt,
            isEarly: false,
          });
        }
      }

      const step = Math.max(1, candidates.length / maxPts);
      const picked: PortraitPoint[] = [];
      for (let i = 0; i < candidates.length && picked.length < maxPts; i += step) {
        picked.push(candidates[Math.floor(i)]);
      }

      // Mark ~40 lower warm candlelight points to appear first (0..12%)
      for (let i = 0; i < Math.min(40, picked.length); i++) {
        const idx = Math.floor((i / 40) * picked.length);
        picked[idx].isEarly = true;
        picked[idx].sy = -worldH * 0.48 - Math.random() * 0.25;
      }

      const squareSize = (worldH / sampleH) * (isMobile ? 1.55 : 1.25);
      setData({ points: picked, squareSize });
    };

    return () => {
      cancelled = true;
    };
  }, [isMobile]);

  if (!data) return null;

  return (
    <Canvas
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, 0, 5.9], fov: 40, near: 0.1, far: 25 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="w-full h-full block"
    >
      <DawnParticles
        points={data.points}
        squareSize={data.squareSize}
        isMobile={isMobile}
        canHover={canHover}
        scrollRef={scrollRef}
        pointerRef={pointerRef}
        onReady={onReady}
      />
    </Canvas>
  );
}
