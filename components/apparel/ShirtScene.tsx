"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { APPAREL_ASSETS } from "@/lib/apparelAssets";
import { createFabricWeaveTexture } from "@/lib/proceduralTextures";

interface ShirtSceneContentProps {
  isMobile: boolean;
  canHover: boolean;
  isDark: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
}

function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.48
    );
    g.addColorStop(0, "rgba(18, 13, 11, 0.22)");
    g.addColorStop(0.55, "rgba(18, 13, 11, 0.09)");
    g.addColorStop(1, "rgba(18, 13, 11, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Tiny smooth settle with <= 2% overshoot */
function easeSettle(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  if (c >= 1) return 1;
  const s = 0.24; // ~1.8% overshoot
  const inv = c - 1;
  return 1 + inv * inv * ((s + 1) * inv + s);
}

function ShirtSceneContent({
  isMobile,
  canHover,
  isDark,
  scrollRef,
  pointerRef,
  onReady,
}: ShirtSceneContentProps) {
  const { camera } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const portraitRef = useRef<THREE.Mesh>(null);
  const orbitRef = useRef<THREE.Mesh>(null);
  const readyFiredRef = useRef(false);
  const smoothedRot = useRef({ x: 0, y: 0 });

  const [
    shirtCreamTex,
    shirtBlackTex,
    haloTex,
    portraitCreamTex,
    portraitBlackTex,
    orbitTex,
  ] = useLoader(THREE.TextureLoader, [
    APPAREL_ASSETS.shirts.Cream,
    APPAREL_ASSETS.shirts.Black,
    APPAREL_ASSETS.layers.halo,
    APPAREL_ASSETS.layers.portrait.Cream,
    APPAREL_ASSETS.layers.portrait.Black,
    APPAREL_ASSETS.layers.orbit,
  ]);

  const shirtTex = isDark ? shirtBlackTex : shirtCreamTex;
  const portraitTex = isDark ? portraitBlackTex : portraitCreamTex;

  useEffect(() => {
    [
      shirtCreamTex,
      shirtBlackTex,
      haloTex,
      portraitCreamTex,
      portraitBlackTex,
      orbitTex,
    ].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    });
  }, [
    shirtCreamTex,
    shirtBlackTex,
    haloTex,
    portraitCreamTex,
    portraitBlackTex,
    orbitTex,
  ]);

  const shadowTex = useMemo(() => createContactShadowTexture(256), []);
  const weaveBump = useMemo(() => createFabricWeaveTexture(256), []);

  // Gently curved, subdivided shirt plane (chest stays flat & still; sleeves/hem flex subtly)
  const { shirtGeo, basePositions } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(3.45, 3.12, 40, 40);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Gentle torso arch so shirt reads as physical fabric, never flat sticker
      const curveZ = -Math.pow(x / 1.9, 2) * 0.14 - Math.pow(y / 2.2, 2) * 0.04;
      pos.setZ(i, curveZ);
    }
    geo.computeVertexNormals();
    const copy = new Float32Array(pos.array);
    return { shirtGeo: geo, basePositions: copy };
  }, []);

  // Artwork plane geometry aligned to chest print ratio (637x1055)
  const artGeo = useMemo(() => new THREE.PlaneGeometry(0.96, 1.59), []);
  const shadowGeo = useMemo(() => new THREE.PlaneGeometry(3.1, 0.85), []);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
      weaveBump.dispose();
      shirtGeo.dispose();
      artGeo.dispose();
      shadowGeo.dispose();
    };
  }, [shadowTex, weaveBump, shirtGeo, artGeo, shadowGeo]);

  useFrame((state) => {
    if (!readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady();
    }

    const t = state.clock.elapsedTime;
    const s = scrollRef.current;

    // 1. Subtle cloth movement on sleeves & hem only (desktop only, chest stays 100% still)
    if (!isMobile) {
      const pos = shirtGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];

        // Mask: 0 across central chest, gently ramps up on outer sleeves & lower hem
        const sleeveMask = Math.max(0, Math.min(1, (Math.abs(bx) - 0.78) / 0.92));
        const hemMask = Math.max(0, Math.min(1, (-by - 0.82) / 0.75));
        const mask = Math.max(sleeveMask, hemMask);

        if (mask > 0.001) {
          const wave =
            Math.sin(t * 1.15 + bx * 1.8) * 0.018 +
            Math.cos(t * 0.85 + by * 2.1) * 0.01;
          pos.setZ(i, bz + wave * mask);
        }
      }
      pos.needsUpdate = true;
    }

    // 2. Scroll choreography
    // Desktop: 12-30% rise, 30-58% exploded, 58-74% settle, 74-84% shift left, 84-100% still
    // Mobile: story runs across 0-100% (order panel is below in normal flow)
    const riseEnd = isMobile ? 0.25 : 0.3;
    const explodeStart = isMobile ? 0.25 : 0.3;
    const explodePeak = isMobile ? 0.65 : 0.58;
    const settleEnd = isMobile ? 0.95 : 0.74;

    const riseT = Math.max(0, Math.min(1, (s - 0.12) / (riseEnd - 0.12)));
    const riseEased = 1 - Math.pow(1 - riseT, 3);
    const shirtY = (1 - riseEased) * -1.45;

    let explodeAmt = 0;
    if (s >= explodeStart && s <= explodePeak) {
      const u = (s - explodeStart) / (explodePeak - explodeStart);
      explodeAmt = u * u * (3 - 2 * u);
    } else if (s > explodePeak && s < settleEnd) {
      const u = (s - explodePeak) / (settleEnd - explodePeak);
      explodeAmt = 1 - easeSettle(u);
    } else {
      explodeAmt = 0;
    }

    // Desktop shift to left columns (74% -> 84%)
    const shiftT = isMobile ? 0 : Math.max(0, Math.min(1, (s - 0.74) / 0.1));
    const shiftEased = shiftT * shiftT * (3 - 2 * shiftT);
    const shirtX = -shiftEased * 1.18;

    // Camera rotates ~30° desktop (18° mobile) during exploded view
    const maxAngle = isMobile ? 0.31 : 0.52;
    const angle = explodeAmt * maxAngle;
    const camZ = isMobile ? 6.15 : 5.45;
    camera.position.set(
      Math.sin(angle) * camZ,
      isMobile ? 0.12 : 0.02,
      Math.cos(angle) * camZ
    );
    camera.lookAt(shirtX * 0.12, 0.0, 0);

    // 3. Artwork layer Z-separation (flush at rest, ~0.35 units apart when exploded)
    const px = canHover && !isMobile ? pointerRef.current.x : 0;
    const py = canHover && !isMobile ? pointerRef.current.y : 0;
    const parallaxScale = explodeAmt * 0.08;

    if (haloRef.current) {
      haloRef.current.position.set(
        px * parallaxScale * 0.5,
        0.16 + py * parallaxScale * 0.5,
        0.04 + explodeAmt * 0.35
      );
    }
    if (portraitRef.current) {
      portraitRef.current.position.set(
        px * parallaxScale * 1.0,
        0.16 + py * parallaxScale * 1.0,
        0.055 + explodeAmt * 0.72
      );
    }
    if (orbitRef.current) {
      orbitRef.current.position.set(
        px * parallaxScale * 1.5,
        0.16 + py * parallaxScale * 1.5,
        0.07 + explodeAmt * 1.08
      );
    }

    // 4. Desktop order-state subtle cursor turn (up to 8° with heavy damping)
    const targetRotY =
      canHover && !isMobile && s >= 0.78 ? px * 0.14 : 0;
    const targetRotX =
      canHover && !isMobile && s >= 0.78 ? -py * 0.06 : 0;
    smoothedRot.current.x += (targetRotX - smoothedRot.current.x) * 0.05;
    smoothedRot.current.y += (targetRotY - smoothedRot.current.y) * 0.05;

    if (rootGroupRef.current) {
      rootGroupRef.current.position.set(shirtX, shirtY, 0);
      rootGroupRef.current.rotation.set(
        smoothedRot.current.x,
        smoothedRot.current.y,
        0
      );
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.52 : 0.72} color="#fff7eb" />
      <directionalLight
        position={[-4, 5, 5]}
        intensity={isDark ? 0.92 : 1.12}
        color="#fff3de"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[4, -2, 3]} intensity={0.28} color="#f5e7d0" />

      <group ref={rootGroupRef} name="shirt-exhibition-root">
        {/* Replacement slot for future real tee.glb */}
        <group name="shirt-mesh-slot">
          <mesh geometry={shirtGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={shirtTex}
              bumpMap={weaveBump}
              bumpScale={0.012}
              transparent
              roughness={0.92}
              metalness={0.0}
              sheen={0.55}
              sheenRoughness={0.78}
              sheenColor={isDark ? "#4A3A3A" : "#FFF8EC"}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Three aligned chest artwork layers (never distorted or recoloured) */}
        <mesh
          ref={haloRef}
          name="artwork-layer-halo"
          geometry={artGeo}
          position={[0, 0.16, 0.04]}
        >
          <meshBasicMaterial map={haloTex} transparent depthWrite={false} />
        </mesh>

        <mesh
          ref={portraitRef}
          name="artwork-layer-portrait"
          geometry={artGeo}
          position={[0, 0.16, 0.055]}
        >
          <meshBasicMaterial map={portraitTex} transparent depthWrite={false} />
        </mesh>

        <mesh
          ref={orbitRef}
          name="artwork-layer-orbit"
          geometry={artGeo}
          position={[0, 0.16, 0.07]}
        >
          <meshBasicMaterial map={orbitTex} transparent depthWrite={false} />
        </mesh>

        {/* Single baked contact shadow plane */}
        <mesh
          geometry={shadowGeo}
          position={[0, -1.78, -0.15]}
          rotation={[-Math.PI / 2.2, 0, 0]}
        >
          <meshBasicMaterial
            map={shadowTex}
            transparent
            opacity={isDark ? 0.25 : 0.75}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}

interface ShirtSceneProps {
  isMobile: boolean;
  canHover: boolean;
  isDark: boolean;
  paused: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onReady: () => void;
}

export function ShirtScene({
  isMobile,
  canHover,
  isDark,
  paused,
  scrollRef,
  pointerRef,
  onReady,
}: ShirtSceneProps) {
  return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, 0.02, isMobile ? 6.15 : 5.45], fov: 40, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="w-full h-full block"
    >
      <ShirtSceneContent
        isMobile={isMobile}
        canHover={canHover}
        isDark={isDark}
        scrollRef={scrollRef}
        pointerRef={pointerRef}
        onReady={onReady}
      />
    </Canvas>
  );
}
