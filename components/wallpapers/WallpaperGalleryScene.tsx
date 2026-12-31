"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { WallpaperItem } from "@/lib/wallpapers";

interface GallerySceneContentProps {
  items: WallpaperItem[];
  isMobile: boolean;
  canHover: boolean;
  activeIndexRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onSelectItem: (index: number) => void;
  onReady: () => void;
}

const COLUMN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const COLUMN_FRAG = `
  precision mediump float;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float across = sin(vUv.x * 3.14159265);
    across = pow(max(across, 0.0), 3.2);
    float along = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    vec3 warm = vec3(0.86, 0.65, 0.34);
    gl_FragColor = vec4(warm, across * along * 0.14 * uIntensity);
  }
`;

function GallerySceneContent({
  items,
  isMobile,
  canHover,
  activeIndexRef,
  velocityRef,
  pointerRef,
  onSelectItem,
  onReady,
}: GallerySceneContentProps) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const dustRef = useRef<THREE.Points>(null);
  const smoothedPosRef = useRef(0);
  const smoothedLeanRef = useRef(0);
  const smoothedCamRef = useRef({ x: 0, y: 0 });
  const startTimeRef = useRef<number | null>(null);
  const readyFiredRef = useRef(false);

  const textures = useLoader(
    THREE.TextureLoader,
    items.map((w) => w.src)
  );

  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    });
  }, [textures]);

  // One soft vertical column of warm light (no orb, no flare, no neon)
  const colGeo = useMemo(() => new THREE.PlaneGeometry(3.4, 8.5), []);
  const colMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: COLUMN_VERT,
        fragmentShader: COLUMN_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uIntensity: { value: 0 } },
      }),
    []
  );

  // Fine drifting dust motes (120 desktop, 40 mobile)
  const dustCount = isMobile ? 40 : 120;
  const { dustGeo, dustSpeeds } = useMemo(() => {
    const pos = new Float32Array(dustCount * 3);
    const speeds = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      pos[i * 3 + 2] = -3 + Math.random() * 5;
      speeds[i] = 0.03 + Math.random() * 0.08;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { dustGeo: g, dustSpeeds: speeds };
  }, [dustCount]);

  const dustMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color("#F3D9A6"),
        size: isMobile ? 0.03 : 0.022,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [isMobile]
  );

  useEffect(() => {
    return () => {
      colGeo.dispose();
      colMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [colGeo, colMat, dustGeo, dustMat]);

  const count = items.length;
  const isSingle = count === 1;
  const isSpiral = count >= 6;

  useFrame((state, delta) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime - startTimeRef.current;

    // 0 -> 0.9s: warm vertical column brightens gently
    const colFade = Math.min(1, elapsed / 0.9);
    colMat.uniforms.uIntensity.value = 1 - Math.pow(1 - colFade, 3);

    // Frame-rate independent damping for smooth turning
    const damp = 1 - Math.exp(-dt * 8.5);
    smoothedPosRef.current +=
      (activeIndexRef.current - smoothedPosRef.current) * damp;

    // Fast movement leans the whole group up to ±3°
    const targetLean = Math.max(-0.052, Math.min(0.052, velocityRef.current * 0.015));
    smoothedLeanRef.current += (targetLean - smoothedLeanRef.current) * damp;
    velocityRef.current *= Math.exp(-dt * 6);

    if (groupRef.current) {
      groupRef.current.rotation.z = smoothedLeanRef.current;
    }

    // Subtle desktop camera cursor shift (max 0.12 units)
    const targetCX = canHover && !isMobile ? pointerRef.current.x * 0.12 : 0;
    const targetCY = canHover && !isMobile ? pointerRef.current.y * 0.08 : 0;
    smoothedCamRef.current.x += (targetCX - smoothedCamRef.current.x) * damp;
    smoothedCamRef.current.y += (targetCY - smoothedCamRef.current.y) * damp;
    camera.position.set(
      smoothedCamRef.current.x,
      smoothedCamRef.current.y,
      isMobile ? 6.4 : 5.4
    );
    camera.lookAt(0, 0, 0);

    // Position every flat natural-proportion plane
    for (let i = 0; i < count; i++) {
      const mesh = meshRefs.current[i];
      if (!mesh) continue;

      const offset = i - smoothedPosRef.current;
      const dist = Math.abs(offset);

      let x = 0;
      let y = 0;
      let z = 0;
      let rotY = 0;
      let scale = 1;

      if (isSingle) {
        x = 0;
        y = 0;
        z = 0;
        rotY = 0;
        scale = isMobile ? 1.0 : 1.1;
      } else if (isSpiral) {
        // 6+ wallpapers: 3D spiral (~50° step per item around the light column)
        const angle = offset * (50 * (Math.PI / 180));
        const radius = isMobile ? 2.4 : 3.6;
        x = Math.sin(angle) * radius;
        z = Math.cos(angle) * radius - radius;
        y = -offset * 0.42;
        rotY = -angle * 0.45;
        scale = Math.max(0.58, 1.0 - dist * 0.14);
      } else {
        // 2–5 wallpapers: wide 3D arc with active wallpaper in front
        const arcStep = isMobile ? 2.1 : 3.1;
        x = offset * arcStep;
        z = -Math.min(dist, 2.5) * (isMobile ? 1.1 : 1.35);
        rotY = Math.max(-0.34, Math.min(0.34, -offset * 0.24));
        scale = Math.max(0.68, 1.0 - dist * 0.2);
      }

      // Entrance stagger (0.3 -> 1.6s)
      const enterT = Math.max(0, Math.min(1, (elapsed - (0.15 + i * 0.06)) / 0.7));
      const enterEase = 1 - Math.pow(1 - enterT, 3);

      mesh.position.set(x, y - (1 - enterEase) * 0.45, z);
      mesh.rotation.set(0, rotY, 0);
      mesh.scale.set(scale * (0.94 + enterEase * 0.06), scale * (0.94 + enterEase * 0.06), 1);

      // Gentle darkening with distance (exact original file colours when in front!)
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const shade = Math.max(0.38, 1.0 - dist * 0.26);
      mat.color.setRGB(shade, shade, shade);
      mat.opacity = enterEase;
    }

    // Drift fine dust
    if (dustRef.current) {
      const attr = dustRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        let dy = attr.getY(i) + dustSpeeds[i] * dt;
        if (dy > 3.2) dy = -3.2;
        attr.setY(i, dy);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <mesh
        geometry={colGeo}
        material={colMat}
        position={[0, 0, -2.6]}
      />
      <points ref={dustRef} geometry={dustGeo} material={dustMat} />

      <group ref={groupRef}>
        {items.map((item, i) => {
          const aspect = item.width / Math.max(1, item.height);
          const baseH = isMobile ? (aspect >= 1 ? 1.8 : 2.6) : aspect >= 1 ? 2.45 : 3.1;
          const baseW = baseH * aspect;

          return (
            <mesh
              key={item.id}
              ref={(el) => {
                meshRefs.current[i] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectItem(i);
              }}
            >
              <planeGeometry args={[baseW, baseH]} />
              <meshBasicMaterial
                map={textures[i]}
                transparent
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>
    </>
  );
}

interface WallpaperGallerySceneProps {
  items: WallpaperItem[];
  isMobile: boolean;
  canHover: boolean;
  activeIndexRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onSelectItem: (index: number) => void;
  onReady: () => void;
}

export function WallpaperGalleryScene({
  items,
  isMobile,
  canHover,
  activeIndexRef,
  velocityRef,
  pointerRef,
  onSelectItem,
  onReady,
}: WallpaperGallerySceneProps) {
  return (
    <Canvas
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0, isMobile ? 6.4 : 5.4], fov: 42, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="w-full h-full block"
    >
      <GallerySceneContent
        items={items}
        isMobile={isMobile}
        canHover={canHover}
        activeIndexRef={activeIndexRef}
        velocityRef={velocityRef}
        pointerRef={pointerRef}
        onSelectItem={onSelectItem}
        onReady={onReady}
      />
    </Canvas>
  );
}
