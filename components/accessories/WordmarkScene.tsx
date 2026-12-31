"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { createMatteStoneBumpTexture } from "@/lib/proceduralTextures";

interface LetterEntry {
  id: string;
  group: THREE.Group;
  center: THREE.Vector3;
  baseZ: number;
  isInteractive: boolean;
}

interface WordmarkContentProps {
  isMobile: boolean;
  canHover: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  cursorTapRef: React.MutableRefObject<number>;
  onReady: () => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Loads /images/aqutovox_wordmark.svg with SVGLoader and extrudes every letter group.
 * Letters stay grounded and whole; only the camera glides smoothly between stops.
 */
function WordmarkContent({
  isMobile,
  canHover,
  scrollRef,
  pointerRef,
  cursorTapRef,
  onReady,
}: WordmarkContentProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const starLightRef = useRef<THREE.PointLight>(null);
  const [entries, setEntries] = useState<LetterEntry[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const readyFiredRef = useRef(false);

  const cursorOffsetRef = useRef({ x: 0, y: 0, press: 0 });
  const zOffsetsRef = useRef<Record<string, number>>({});

  // PBR Materials: matte velvet/stone burgundy faces, darker sides, emissive satin gold star
  const bumpMap = useMemo(() => createMatteStoneBumpTexture(256), []);
  const mats = useMemo(() => {
    const face = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#681F35"),
      bumpMap,
      bumpScale: 0.006,
      roughness: 0.72,
      metalness: 0.06,
      sheen: 0.35,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color("#9B4760"),
    });
    const side = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#501729"),
      bumpMap,
      bumpScale: 0.006,
      roughness: 0.82,
      metalness: 0.05,
    });
    const goldFace = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#C8963E"),
      emissive: new THREE.Color("#E5A948"),
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    });
    const goldSide = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#9B7228"),
      emissive: new THREE.Color("#7A5218"),
      emissiveIntensity: 0.2,
      roughness: 0.38,
      metalness: 0.8,
    });
    return { face, side, goldFace, goldSide };
  }, [bumpMap]);

  useEffect(() => {
    let cancelled = false;
    const loader = new SVGLoader();

    loader.load("/images/aqutovox_wordmark.svg", (svgData) => {
      if (cancelled) return;

      // Normalize SVG space (2655 x 351) into clean world units (~10 units wide x ~1.32 tall)
      const svgW = 2655;
      const svgH = 351;
      const worldScale = 10.0 / svgW;
      const extrudeDepth = (svgH * worldScale) * 0.18; // ~18% of letter height

      const created: LetterEntry[] = [];
      const geosToDispose: THREE.BufferGeometry[] = [];

      // Group paths by parent <g id="letter-...">
      const grouped = new Map<string, THREE.Shape[]>();
      svgData.paths.forEach((p) => {
        const node = p.userData?.node as Element | undefined;
        const parentId = node?.parentElement?.id || "letter-unknown";
        const shapes = SVGLoader.createShapes(p);
        if (!grouped.has(parentId)) grouped.set(parentId, []);
        grouped.get(parentId)!.push(...shapes);
      });

      grouped.forEach((shapes, id) => {
        if (shapes.length === 0) return;
        const isStar = id === "letter-star";
        const geo = new THREE.ExtrudeGeometry(shapes, {
          depth: extrudeDepth / worldScale,
          bevelEnabled: true,
          bevelThickness: 2.2,
          bevelSize: 1.6,
          bevelSegments: 2,
          curveSegments: 4,
        });
        // Scale & flip Y from SVG coordinate space into centered Three.js world space
        geo.scale(worldScale, -worldScale, worldScale);
        geo.translate(-(svgW * worldScale) / 2, (svgH * worldScale) / 2, -extrudeDepth / 2);
        geo.computeBoundingBox();
        geosToDispose.push(geo);

        const box = geo.boundingBox ?? new THREE.Box3();
        const center = new THREE.Vector3();
        box.getCenter(center);

        const mesh = new THREE.Mesh(
          geo,
          isStar ? [mats.goldFace, mats.goldSide] : [mats.face, mats.side]
        );
        mesh.name = id;

        const g = new THREE.Group();
        g.name = `group-${id}`;
        g.add(mesh);

        // The T is a cross — never reacts to hover
        const isInteractive = id !== "letter-T" && id !== "letter-star" && id !== "letter-cross" && id !== "letter-cursor";
        created.push({
          id,
          group: g,
          center,
          baseZ: 0,
          isInteractive,
        });
      });

      setEntries(created);
      if (!readyFiredRef.current) {
        readyFiredRef.current = true;
        onReady();
      }

      return () => {
        geosToDispose.forEach((g) => g.dispose());
      };
    });

    return () => {
      cancelled = true;
    };
  }, [mats, onReady]);

  useEffect(() => {
    return () => {
      bumpMap.dispose();
      mats.face.dispose();
      mats.side.dispose();
      mats.goldFace.dispose();
      mats.goldSide.dispose();
    };
  }, [mats, bumpMap]);

  // Helper to fetch letter center X dynamically
  const letterX = (id: string, fallback: number) =>
    entries.find((e) => e.id === id)?.center.x ?? fallback;

  useFrame((state, delta) => {
    const s = scrollRef.current;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    const xA = letterX("letter-star", -4.45);
    const xT = letterX("letter-T", -0.66);
    const xCursor = letterX("letter-cursor", 3.12);

    // Camera stops with ~6% holds around each detail:
    //  0..10%: extreme close abstract burgundy edge
    // 10..28%: star in A (20° from left)
    // 28..52%: T (cross upright, direct front frame)
    // 52..74%: cursor in O2
    // 74..92%: pull back to full wordmark
    // 92..100%: hold full wordmark
    const fullZ = isMobile ? 16.2 : 9.4;
    const detailZ = isMobile ? 3.2 : 2.35;

    let tx = xA - 0.6;
    let ty = 0.0;
    let tz = isMobile ? 2.1 : 1.45;
    let lookX = xA;
    let lookY = -0.15;

    if (s < 0.1) {
      // Very close abstract burgundy corner
      const u = smoothstep(0.0, 0.1, s);
      tx = lerp(xA - 1.1, xA - (isMobile ? 0.35 : 0.85), u);
      lookX = xA;
      lookY = lerp(-0.35, -0.22, u);
      tz = lerp(isMobile ? 1.8 : 1.25, detailZ, u);
    } else if (s < 0.28) {
      // Hold at star in A (~20° left on desktop)
      tx = xA - (isMobile ? 0.25 : 0.78);
      lookX = xA + (isMobile ? 0.0 : 0.25);
      lookY = isMobile ? -0.28 : -0.24;
      tz = detailZ;
    } else if (s < 0.52) {
      // Glide past Q, U to T (direct front face on cross)
      const u = smoothstep(0.28, 0.42, s);
      tx = lerp(xA - (isMobile ? 0.25 : 0.78), xT, u);
      lookX = lerp(xA + (isMobile ? 0.0 : 0.25), xT, u);
      lookY = lerp(isMobile ? -0.28 : -0.24, 0.0, u);
      tz = lerp(detailZ, isMobile ? 3.6 : 2.85, u);
    } else if (s < 0.74) {
      // Glide past O1, V (small cross passes close) to cursor in O2
      const u = smoothstep(0.52, 0.65, s);
      tx = lerp(xT, xCursor + (isMobile ? 0.0 : 0.35), u);
      lookX = lerp(xT, xCursor, u);
      lookY = lerp(0.0, isMobile ? -0.05 : -0.02, u);
      tz = lerp(isMobile ? 3.6 : 2.85, isMobile ? 3.1 : 2.2, u);
    } else {
      // Pull back smoothly to full wordmark (74..92%), hold (92..100%)
      const u = smoothstep(0.74, 0.92, s);
      tx = lerp(xCursor + (isMobile ? 0.0 : 0.35), 0, u);
      lookX = lerp(xCursor, 0, u);
      lookY = lerp(isMobile ? -0.05 : -0.02, isMobile ? -0.25 : -0.22, u);
      tz = lerp(isMobile ? 3.1 : 2.2, fullZ, u);
    }

    camera.position.set(tx, ty, tz);
    camera.lookAt(lookX, lookY, 0);

    // Subtle light glint once as camera holds at the star in A
    if (starLightRef.current) {
      const glint = Math.exp(-Math.pow((s - 0.19) * 14, 2));
      starLightRef.current.position.set(xA - 0.3 + Math.sin(t * 0.8) * 0.15, 0.35, 1.4);
      starLightRef.current.intensity = 1.6 + glint * 7.0;
    }

    // Per-letter hover micro-lift in full view (T does not react)
    const inFullView = s >= 0.74;
    for (const entry of entries) {
      if (entry.id === "letter-cursor") {
        // Desktop cursor surprise: follow pointer slightly inside O2; mobile tap press
        const targetX = canHover && !isMobile && s >= 0.5 ? pointerRef.current.x * 0.045 : 0;
        const targetY = canHover && !isMobile && s >= 0.5 ? pointerRef.current.y * 0.045 : 0;
        cursorOffsetRef.current.x += (targetX - cursorOffsetRef.current.x) * 0.1;
        cursorOffsetRef.current.y += (targetY - cursorOffsetRef.current.y) * 0.1;

        const tapAge = performance.now() - cursorTapRef.current;
        const press = tapAge < 220 ? Math.sin((tapAge / 220) * Math.PI) * -0.06 : 0;

        entry.group.position.set(
          cursorOffsetRef.current.x,
          cursorOffsetRef.current.y,
          press
        );
        continue;
      }

      if (!entry.isInteractive) continue;
      const targetZ = inFullView && hoveredId === entry.id ? 0.08 : 0;
      const curr = zOffsetsRef.current[entry.id] ?? 0;
      const next = curr + (targetZ - curr) * Math.min(1, dt * 10);
      zOffsetsRef.current[entry.id] = next;
      entry.group.position.z = next;
    }
  });

  return (
    <>
      {/* Soft upper-left key light with shadow mapping + even fill */}
      <ambientLight intensity={0.78} color="#fff7eb" />
      <directionalLight
        position={[-6, 8, 6]}
        intensity={1.4}
        color="#fff3e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[5, -3, 4]} intensity={0.4} color="#f5e6d0" />
      <pointLight
        ref={starLightRef}
        color="#FFE2A6"
        intensity={1.6}
        distance={5}
        decay={2}
      />

      <group ref={rootRef} name="aqutovox-wordmark-3d">
        {entries.map((entry) => (
          <primitive
            key={entry.id}
            object={entry.group}
            onPointerOver={(e: { stopPropagation: () => void }) => {
              if (!canHover || !entry.isInteractive) return;
              e.stopPropagation();
              setHoveredId(entry.id);
            }}
            onPointerOut={() => {
              if (hoveredId === entry.id) setHoveredId(null);
            }}
          />
        ))}
      </group>
    </>
  );
}

interface WordmarkSceneProps {
  isMobile: boolean;
  canHover: boolean;
  paused: boolean;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  cursorTapRef: React.MutableRefObject<number>;
  onReady: () => void;
}

export function WordmarkScene({
  isMobile,
  canHover,
  paused,
  scrollRef,
  pointerRef,
  cursorTapRef,
  onReady,
}: WordmarkSceneProps) {
  return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 2]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [-4.4, 0, isMobile ? 2.1 : 1.45], fov: 38, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="w-full h-full block"
    >
      <WordmarkContent
        isMobile={isMobile}
        canHover={canHover}
        scrollRef={scrollRef}
        pointerRef={pointerRef}
        cursorTapRef={cursorTapRef}
        onReady={onReady}
      />
    </Canvas>
  );
}
