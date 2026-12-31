"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface SampledPixel {
  x: number;
  y: number;
  sx: number;
  sy: number;
  sz: number;
  distNorm: number;
  isGold: boolean;
  delay: number;
}

interface SymbolPixelsProps {
  pixels: SampledPixel[];
  squareSize: number;
  hostRadius: number;
  hostCenter: { x: number; y: number };
  onComplete: () => void;
  onReady: () => void;
}

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function SymbolPixels({
  pixels,
  squareSize,
  hostRadius,
  hostCenter,
  onComplete,
  onReady,
}: SymbolPixelsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const hostRef = useRef<THREE.Mesh>(null);
  const sweepRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const startTimeRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const geometry = useMemo(() => {
    const g = new THREE.OctahedronGeometry(squareSize * 0.62, 0);
    g.scale(0.95, 1.25, 0.95);
    return g;
  }, [squareSize]);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: new THREE.Color("#C8963E"),
        emissiveIntensity: 0.42,
        metalness: 0.85,
        roughness: 0.25,
        clearcoat: 0.5,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      }),
    []
  );

  const hostGeo = useMemo(() => new THREE.CircleGeometry(hostRadius, 64), [hostRadius]);
  const hostMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#F7F2E9"),
        transparent: true,
        opacity: 0,
      }),
    []
  );

  // Soft gold light sweep band shader
  const sweepGeo = useMemo(() => new THREE.PlaneGeometry(4.2, 4.2), []);
  const sweepMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uSweep: { value: -1.5 },
          uOpacity: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          precision mediump float;
          uniform float uSweep;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float diag = (vUv.x - 0.5) * 1.4 + (vUv.y - 0.5) * 0.4;
            float band = exp(-pow((diag - uSweep) * 6.0, 2.0));
            vec3 gold = vec3(0.784, 0.588, 0.243);
            gl_FragColor = vec4(gold, band * uOpacity * 0.38);
          }
        `,
      }),
    []
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const cream = new THREE.Color("#F7F2E9");
    const gold = new THREE.Color("#C8963E");

    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      dummy.position.set(p.sx, p.sy, p.sz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tempColor.copy(p.isGold ? gold : cream);
      mesh.setColorAt(i, tempColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    onReady();

    return () => {
      geometry.dispose();
      material.dispose();
      hostGeo.dispose();
      hostMat.dispose();
      sweepGeo.dispose();
      sweepMat.dispose();
    };
  }, [pixels, dummy, tempColor, geometry, material, hostGeo, hostMat, sweepGeo, sweepMat, onReady]);

  useFrame((state) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startTimeRef.current;

    // Slight forward camera ease for parallax (0.0 -> 1.3s)
    const camProgress = Math.min(1, elapsed / 1.3);
    camera.position.z = 5.4 - easeOutExpo(camProgress) * 0.55;

    // 0.0 -> 0.9s: Squares assemble from scattered positions inward from outer rays
    const mesh = meshRef.current;
    if (mesh && elapsed <= 1.05) {
      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        const localT = Math.max(0, Math.min(1, (elapsed - p.delay) / 0.58));
        const eased = easeOutExpo(localT);
        const x = p.sx + (p.x - p.sx) * eased;
        const y = p.sy + (p.y - p.sy) * eased;
        const z = p.sz * (1 - eased);
        dummy.position.set(x, y, z);
        const s = 0.7 + eased * 0.3;
        dummy.scale.set(s, s, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // 0.9 -> 1.3s: Central Host appears as one solid, still circle
    if (hostRef.current) {
      const hostT = Math.max(0, Math.min(1, (elapsed - 0.9) / 0.32));
      hostMat.opacity = easeOutExpo(hostT);
    }

    // 0.9 -> 1.3s: Soft band of gold light passes once across the rays
    if (sweepRef.current) {
      const sweepT = Math.max(0, Math.min(1, (elapsed - 0.9) / 0.4));
      sweepMat.uniforms.uSweep.value = -1.2 + sweepT * 2.4;
      sweepMat.uniforms.uOpacity.value = Math.sin(sweepT * Math.PI);
    }

    if (elapsed >= 1.3 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  });

  return (
    <group>
      <ambientLight intensity={0.75} color="#fff6e6" />
      <directionalLight position={[4, 5, 4]} intensity={1.35} color="#ffe3b0" />
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, pixels.length]}
        frustumCulled={false}
      />
      <mesh
        ref={hostRef}
        geometry={hostGeo}
        material={hostMat}
        position={[hostCenter.x, hostCenter.y, 0.01]}
      />
      <mesh
        ref={sweepRef}
        geometry={sweepGeo}
        material={sweepMat}
        position={[0, 0, 0.02]}
      />
    </group>
  );
}

interface OpeningSceneProps {
  isMobile: boolean;
  onReady: () => void;
  onPhaseComplete: () => void;
  onError: () => void;
}

export function OpeningScene({
  isMobile,
  onReady,
  onPhaseComplete,
  onError,
}: OpeningSceneProps) {
  const [data, setData] = useState<{
    pixels: SampledPixel[];
    squareSize: number;
    hostRadius: number;
    hostCenter: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "/images/aqutovox_symbol_white.png";

    img.onload = () => {
      if (cancelled) return;
      try {
        const maxInstances = isMobile ? 1800 : 6000;
        const sampleH = isMobile ? 96 : 156;
        const aspect = img.width / img.height;
        const sampleW = Math.round(sampleH * aspect);

        const off = document.createElement("canvas");
        off.width = sampleW;
        off.height = sampleH;
        const ctx = off.getContext("2d");
        if (!ctx) {
          onError();
          return;
        }
        ctx.drawImage(img, 0, 0, sampleW, sampleH);
        const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data;

        // World dimensions of symbol
        const worldH = 3.2;
        const worldW = worldH * aspect;

        // Monstrance Host circle location in normalized image space
        // Visually measured from aqutovox_symbol_white.png (centered ~0.5, y ~0.37)
        const hostNormX = 0.495;
        const hostNormY = 0.372;
        const hostNormR = 0.132;
        const hostWorldX = (hostNormX - 0.5) * worldW;
        const hostWorldY = (0.5 - hostNormY) * worldH;
        const hostWorldR = hostNormR * worldH * 0.72;

        const candidates: {
          x: number;
          y: number;
          distFromHost: number;
        }[] = [];

        for (let py = 0; py < sampleH; py++) {
          for (let px = 0; px < sampleW; px++) {
            const idx = (py * sampleW + px) * 4;
            const alpha = imgData[idx + 3];
            if (alpha < 128) continue;

            const nx = px / sampleW;
            const ny = py / sampleH;
            const wx = (nx - 0.5) * worldW;
            const wy = (0.5 - ny) * worldH;

            // Reverence rule: never pixelate the central Host
            const dHost = Math.hypot(wx - hostWorldX, wy - hostWorldY);
            if (dHost < hostWorldR * 1.02) continue;

            candidates.push({ x: wx, y: wy, distFromHost: dHost });
          }
        }

        // Subsample deterministically to stay within maxInstances
        const step = Math.max(1, candidates.length / maxInstances);
        const maxDist = candidates.reduce((m, c) => Math.max(m, c.distFromHost), 0.001);
        const pixels: SampledPixel[] = [];

        for (let i = 0; i < candidates.length && pixels.length < maxInstances; i += step) {
          const c = candidates[Math.floor(i)];
          const distNorm = Math.min(1, c.distFromHost / maxDist);
          // Outer rays stagger first -> inward
          const delay = (1 - distNorm) * 0.28 + Math.random() * 0.05;
          const angle = Math.atan2(c.y - hostWorldY, c.x - hostWorldX);
          const spread = 0.65 + Math.random() * 1.85;
          pixels.push({
            x: c.x,
            y: c.y,
            sx: c.x + Math.cos(angle) * spread,
            sy: c.y + Math.sin(angle) * spread,
            sz: (Math.random() - 0.35) * 3.8,
            distNorm,
            isGold: Math.random() < 0.1,
            delay,
          });
        }

        const squareSize = (worldH / sampleH) * (step > 1.2 ? 1.15 : 0.98);
        setData({
          pixels,
          squareSize,
          hostRadius: hostWorldR,
          hostCenter: { x: hostWorldX, y: hostWorldY },
        });
      } catch {
        onError();
      }
    };

    img.onerror = () => {
      if (!cancelled) onError();
    };

    return () => {
      cancelled = true;
    };
  }, [isMobile, onError]);

  if (!data) return null;

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5.4], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x120d0b, 1);
      }}
      className="w-full h-full"
    >
      <SymbolPixels
        pixels={data.pixels}
        squareSize={data.squareSize}
        hostRadius={data.hostRadius}
        hostCenter={data.hostCenter}
        onComplete={onPhaseComplete}
        onReady={onReady}
      />
    </Canvas>
  );
}
