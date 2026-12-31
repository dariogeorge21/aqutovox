"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MONSTRANCE_HOST_Y } from "@/components/hero/Monstrance";

interface PixelFieldProps {
  isMobile: boolean;
  entranceRef: React.MutableRefObject<number>;
  scrollRef: React.MutableRefObject<number>;
}

interface ParticleState {
  baseX: number;
  baseY: number;
  z: number;
  speed: number;
  life: number;
  phase: number;
  maxScale: number;
  driftY: number;
}

/**
 * Resting gold square particles drifting off the right-hand rays.
 * Strictly beyond the right-hand rays — the metal itself never dissolves.
 * Desktop: ~60 squares, Mobile: ~24 squares.
 */
export function PixelField({
  isMobile,
  entranceRef,
  scrollRef,
}: PixelFieldProps) {
  const count = isMobile ? 24 : 60;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const geometry = useMemo(() => new THREE.PlaneGeometry(0.11, 0.11), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#C8963E"),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    []
  );

  const particles = useMemo<ParticleState[]>(() => {
    const arr: ParticleState[] = [];
    for (let i = 0; i < count; i++) {
      // Spawn strictly beyond right-hand rays, kept in the ray band clear of "creativity."
      const spreadY = (Math.random() - 0.35) * 1.45;
      arr.push({
        baseX: 1.32 + Math.random() * 0.42,
        baseY: MONSTRANCE_HOST_Y + 0.18 + spreadY,
        z: -0.15 + Math.random() * 0.35,
        speed: 0.14 + Math.random() * 0.22,
        life: 1.8 + Math.random() * 2.2,
        phase: Math.random() * 4.0,
        maxScale: 0.28 + Math.random() * 0.78,
        driftY: (Math.random() - 0.35) * 0.12,
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = state.clock.elapsedTime;
    const e = entranceRef.current;
    const s = scrollRef.current;

    // Fade gold resting pixels gently as the full-screen burgundy shader fills in (45% -> 80%)
    const scrollVis = s < 0.45 ? 1 : Math.max(0, 1 - (s - 0.45) / 0.35);
    material.opacity = 0.88 * e * scrollVis;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const age = ((t + p.phase) % p.life) / p.life; // 0 -> 1
      const x = p.baseX + age * p.speed * 7.5;
      const y = p.baseY + age * p.driftY;
      // Grow softly on spawn, shrink and fade toward end
      const scaleCurve =
        age < 0.12 ? age / 0.12 : Math.max(0, 1 - (age - 0.12) / 0.88);
      const scale = p.maxScale * scaleCurve;

      dummy.position.set(x, y, p.z);
      dummy.scale.set(scale, scale, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
}
