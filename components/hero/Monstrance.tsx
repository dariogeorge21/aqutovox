"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  createGoldRoughnessTexture,
  createHostTexture,
} from "@/components/hero/monstranceMaterials";
import { createBrushedBumpTexture } from "@/lib/proceduralTextures";

export interface MonstranceProps {
  /** Shared ref controlling entrance lighting (0 = dark silhouette, 1 = fully lit) */
  entranceRef: React.MutableRefObject<number>;
  /** Shared ref controlling scroll progress (0 -> 1) */
  scrollRef: React.MutableRefObject<number>;
}

/** Vertical center of the Host in local monstrance space (total height ~5.0 units) */
export const MONSTRANCE_HOST_Y = 0.62;
export const MONSTRANCE_HOST_RADIUS = 0.44;

/**
 * Procedural 3D monstrance modeled directly from the AQUTOVOX logo silhouette.
 *
 * Reverence rules:
 * - Always upright and whole. Never spins, tilts, bends, breaks, or follows the cursor.
 * - The Host is a solid, flat cream disc with a fine engraved cross (never pixelated).
 */
export function Monstrance({ entranceRef, scrollRef }: MonstranceProps) {
  const raysRef = useRef<THREE.InstancedMesh>(null);
  const rivetsRef = useRef<THREE.InstancedMesh>(null);
  const hostMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const goldMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const arcMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hostGlowRef = useRef<THREE.PointLight>(null);

  const roughnessMap = useMemo(() => createGoldRoughnessTexture(256), []);
  const bumpMap = useMemo(() => createBrushedBumpTexture(256), []);
  const hostTexture = useMemo(() => createHostTexture(512), []);

  // Primary antique gold PBR material: clearcoat, bumpMap, roughnessMap, subtle warm emissive
  const goldMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#C8963E"),
        metalness: 1.0,
        roughness: 0.3,
        roughnessMap,
        bumpMap,
        bumpScale: 0.008,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
        emissive: new THREE.Color("#5A3B10"),
        emissiveIntensity: 0.14,
        envMapIntensity: 1.35,
      }),
    [roughnessMap, bumpMap]
  );

  // Subtle dimmer gold PBR for outer partial arc
  const arcMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#C8963E"),
        metalness: 0.95,
        roughness: 0.36,
        roughnessMap,
        bumpMap,
        bumpScale: 0.006,
        clearcoat: 0.25,
        emissive: new THREE.Color("#4A300D"),
        emissiveIntensity: 0.1,
        envMapIntensity: 1.05,
      }),
    [roughnessMap, bumpMap]
  );

  // Solid Host material with fine engraved cross and warm subtle emissive light
  const hostMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: hostTexture,
        color: new THREE.Color("#F7F2E9"),
        emissive: new THREE.Color("#FFF2D8"),
        emissiveIntensity: 0.55,
        roughness: 0.88,
        metalness: 0.0,
      }),
    [hostTexture]
  );

  // Tapered ray spike geometry (pointing along +Y from origin)
  const rayGeometry = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.036, 1, 4, 1);
    // Flatten slightly front-to-back like forged gold rays
    geo.scale(1.0, 1.0, 0.35);
    geo.translate(0, 0.5, 0);
    return geo;
  }, []);

  // Small bead rivets between the two torus rings
  const rivetGeometry = useMemo(() => new THREE.SphereGeometry(0.022, 10, 10), []);

  // Stem, ornate knot (nodus), lower collar, and stepped base via LatheGeometry
  const stemGeometry = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -2.22),
      new THREE.Vector2(0.46, -2.22),
      new THREE.Vector2(0.40, -2.14),
      new THREE.Vector2(0.22, -1.94),
      new THREE.Vector2(0.11, -1.88),
      new THREE.Vector2(0.09, -1.48),
      // Lower minor collar
      new THREE.Vector2(0.19, -1.40),
      new THREE.Vector2(0.21, -1.34),
      new THREE.Vector2(0.17, -1.28),
      new THREE.Vector2(0.085, -1.20),
      new THREE.Vector2(0.085, -1.04),
      // Main ornate central knot (nodus)
      new THREE.Vector2(0.22, -0.94),
      new THREE.Vector2(0.29, -0.82),
      new THREE.Vector2(0.26, -0.70),
      new THREE.Vector2(0.14, -0.60),
      // Upper stem flare
      new THREE.Vector2(0.10, -0.52),
      new THREE.Vector2(0.15, -0.42),
      new THREE.Vector2(0.18, -0.34),
      new THREE.Vector2(0.09, -0.28),
      new THREE.Vector2(0.075, -0.02),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, []);

  // Upper spire supporting the top cross
  const upperStemGeometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.085, 1.15, 0.045);
    return geo;
  }, []);

  // Bevelled cross bars
  const crossVGeometry = useMemo(() => new THREE.BoxGeometry(0.095, 0.44, 0.055), []);
  const crossHGeometry = useMemo(() => new THREE.BoxGeometry(0.56, 0.092, 0.055), []);
  const crossCapGeometry = useMemo(() => new THREE.SphereGeometry(0.056, 12, 12), []);

  // Alternating long and short ray instances (matching the AQUTOVOX logo silhouette)
  const rayData = useMemo(() => {
    const items: { angle: number; length: number; width: number }[] = [];
    const total = 36;
    for (let i = 0; i < total; i++) {
      const angle = (i / total) * Math.PI * 2;
      // Leave clean gaps for top cross stem (PI/2) and lower stem (-PI/2)
      const normA = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const distTop = Math.abs(normA - Math.PI / 2);
      const distBot = Math.abs(normA - (Math.PI * 3) / 2);
      if (distTop < 0.14 || distBot < 0.14) continue;

      const isLong = i % 2 === 0;
      // Slightly longer horizontal/cardinal rays as in the logo
      const horizBoost = Math.pow(Math.abs(Math.cos(angle)), 2) * 0.22;
      // Subtle asymmetry: right rays taper gently as they transition to light pixels
      const length = (isLong ? 0.78 : 0.48) + horizBoost * (isLong ? 1.0 : 0.5);
      const width = isLong ? 1.0 : 0.72;
      items.push({ angle, length, width });
    }
    return items;
  }, []);

  // 8 evenly spaced rivets between the inner and outer torus rings
  const rivetPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      arr.push([
        Math.cos(a) * 0.605,
        MONSTRANCE_HOST_Y + Math.sin(a) * 0.605,
        0.048,
      ]);
    }
    return arr;
  }, []);

  // Populate InstancedMeshes once
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (raysRef.current) {
      rayData.forEach((r, i) => {
        const startR = 0.65;
        dummy.position.set(
          Math.cos(r.angle) * startR,
          MONSTRANCE_HOST_Y + Math.sin(r.angle) * startR,
          -0.015
        );
        dummy.rotation.set(0, 0, r.angle - Math.PI / 2);
        dummy.scale.set(r.width, r.length, 1);
        dummy.updateMatrix();
        raysRef.current!.setMatrixAt(i, dummy.matrix);
      });
      raysRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rivetsRef.current) {
      rivetPositions.forEach((pos, i) => {
        dummy.position.set(...pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rivetsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rivetsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [rayData, rivetPositions]);

  // Dispose procedural textures & geometries on unmount
  useEffect(() => {
    return () => {
      roughnessMap.dispose();
      bumpMap.dispose();
      hostTexture.dispose();
      goldMaterial.dispose();
      arcMaterial.dispose();
      hostMaterial.dispose();
      rayGeometry.dispose();
      rivetGeometry.dispose();
      stemGeometry.dispose();
      upperStemGeometry.dispose();
      crossVGeometry.dispose();
      crossHGeometry.dispose();
      crossCapGeometry.dispose();
    };
  }, [
    roughnessMap,
    hostTexture,
    goldMaterial,
    arcMaterial,
    hostMaterial,
    rayGeometry,
    rivetGeometry,
    stemGeometry,
    upperStemGeometry,
    crossVGeometry,
    crossHGeometry,
    crossCapGeometry,
  ]);

  // Animate entrance lighting (Host first -> rays outward) & scroll fade-to-burgundy
  useFrame(() => {
    const e = entranceRef.current;
    const s = scrollRef.current;

    // Entrance: Host lights first (0.0 -> 0.65), gold metal follows (0.18 -> 1.0)
    const hostEnter = Math.min(1, Math.max(0, e / 0.65));
    const metalEnter = Math.min(1, Math.max(0, (e - 0.16) / 0.84));

    // Scroll 85% -> 95%: Host light fades gently to burgundy (last thing visible)
    const hostFadeOut = s < 0.85 ? 1 : Math.max(0, 1 - (s - 0.85) / 0.1);

    if (goldMatRef.current) {
      goldMatRef.current.envMapIntensity = 0.08 + metalEnter * 1.17;
    }
    if (arcMatRef.current) {
      arcMatRef.current.envMapIntensity = 0.05 + metalEnter * 0.95;
    }
    if (hostMatRef.current) {
      hostMatRef.current.emissiveIntensity =
        (0.08 + hostEnter * 0.52) * hostFadeOut;
      const baseCol = new THREE.Color("#F7F2E9");
      const burgCol = new THREE.Color("#681F35");
      hostMatRef.current.color.copy(baseCol).lerp(burgCol, 1 - hostFadeOut);
    }
    if (hostGlowRef.current) {
      hostGlowRef.current.intensity = hostEnter * 1.4 * hostFadeOut;
    }
  });

  // Assign material refs cleanly
  useEffect(() => {
    goldMatRef.current = goldMaterial;
    arcMatRef.current = arcMaterial;
    hostMatRef.current = hostMaterial;
  }, [goldMaterial, arcMaterial, hostMaterial]);

  return (
    <group name="monstrance-root">
      {/* Subtle warm point light emanating from the Host */}
      <pointLight
        ref={hostGlowRef}
        position={[0, MONSTRANCE_HOST_Y, 0.55]}
        color="#FFE8BD"
        intensity={1.4}
        distance={5.5}
        decay={2}
      />

      {/* Solid cream Host disc with engraved cross */}
      <mesh
        position={[0, MONSTRANCE_HOST_Y, 0.015]}
        material={hostMaterial}
        name="monstrance-host"
      >
        <circleGeometry args={[MONSTRANCE_HOST_RADIUS, 64]} />
      </mesh>

      {/* Subtle dark inner lunette bezel */}
      <mesh position={[0, MONSTRANCE_HOST_Y, 0.02]}>
        <torusGeometry args={[MONSTRANCE_HOST_RADIUS + 0.025, 0.024, 16, 64]} />
        <meshStandardMaterial color="#241610" metalness={0.6} roughness={0.65} />
      </mesh>

      {/* Inner gold torus ring around the Host */}
      <mesh position={[0, MONSTRANCE_HOST_Y, 0.028]} material={goldMaterial}>
        <torusGeometry args={[0.53, 0.042, 24, 72]} />
      </mesh>

      {/* Outer gold torus ring */}
      <mesh position={[0, MONSTRANCE_HOST_Y, 0.018]} material={goldMaterial}>
        <torusGeometry args={[0.66, 0.036, 24, 72]} />
      </mesh>

      {/* Decorative rivets between inner & outer rings */}
      <instancedMesh
        ref={rivetsRef}
        args={[rivetGeometry, goldMaterial, rivetPositions.length]}
      />

      {/* Alternating long & short tapered gold rays */}
      <instancedMesh
        ref={raysRef}
        args={[rayGeometry, goldMaterial, rayData.length]}
        castShadow
        receiveShadow
      />

      {/* Thin partial outer arc wrapping from lower-left clockwise over top-right */}
      <mesh
        position={[0, MONSTRANCE_HOST_Y - 0.04, -0.04]}
        rotation={[0, 0, Math.PI * 0.25]}
        material={arcMaterial}
      >
        <torusGeometry args={[1.66, 0.014, 12, 96, Math.PI * 1.18]} />
      </mesh>

      {/* Stem, ornate knot, and stepped base (LatheGeometry) */}
      <mesh geometry={stemGeometry} material={goldMaterial} castShadow receiveShadow />

      {/* Grounded square stepped plinth cleanly under the circular lathe base */}
      <mesh position={[0, -2.37, 0]} material={goldMaterial} castShadow receiveShadow>
        <boxGeometry args={[1.44, 0.11, 0.96]} />
      </mesh>
      <mesh position={[0, -2.26, 0]} material={goldMaterial} castShadow receiveShadow>
        <boxGeometry args={[1.16, 0.11, 0.78]} />
      </mesh>

      {/* Small decorative ring band around the central nodus */}
      <mesh
        position={[0, -0.82, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={goldMaterial}
      >
        <torusGeometry args={[0.295, 0.018, 12, 32]} />
      </mesh>

      {/* Upper spire connecting frame to top cross */}
      <mesh
        position={[0, MONSTRANCE_HOST_Y + 1.18, 0]}
        geometry={upperStemGeometry}
        material={goldMaterial}
      />

      {/* Top Cross (simple bevelled boxes + end caps) */}
      <group position={[0, MONSTRANCE_HOST_Y + 1.78, 0]}>
        <mesh geometry={crossVGeometry} material={goldMaterial} />
        <mesh
          position={[0, 0.06, 0]}
          geometry={crossHGeometry}
          material={goldMaterial}
        />
        <mesh
          position={[0, 0.22, 0]}
          geometry={crossCapGeometry}
          material={goldMaterial}
        />
        <mesh
          position={[-0.28, 0.06, 0]}
          geometry={crossCapGeometry}
          material={goldMaterial}
        />
        <mesh
          position={[0.28, 0.06, 0]}
          geometry={crossCapGeometry}
          material={goldMaterial}
        />
      </group>
    </group>
  );
}
