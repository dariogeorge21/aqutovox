"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MONSTRANCE_HOST_Y } from "@/components/hero/Monstrance";
import { createBokehGlowTexture } from "@/lib/proceduralTextures";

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
  spinSpeed: number;
}

/**
 * GPU-instanced procedural crystalline light shards (OctahedronGeometry)
 * with PBR emissive gold material + soft Depth-of-Field bokeh glow halo planes.
 * Replaces flat square lighting blocks.
 */
export function PixelField({
  isMobile,
  entranceRef,
  scrollRef,
}: PixelFieldProps) {
  const count = isMobile ? 28 : 68;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const bokehRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Procedural faceted crystal geometry (replaces flat squares)
  const shardGeo = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(0.055, 0);
    geo.scale(0.85, 1.35, 0.85);
    return geo;
  }, []);

  // PBR emissive metallic gold material
  const shardMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#C8963E"),
        emissive: new THREE.Color("#E5A948"),
        emissiveIntensity: 0.72,
        metalness: 0.92,
        roughness: 0.22,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
        transparent: true,
        opacity: 0.92,
      }),
    []
  );

  // Soft circular bokeh halo billboard for Depth-of-Field warmth
  const bokehTex = useMemo(() => createBokehGlowTexture(128), []);
  const bokehGeo = useMemo(() => new THREE.PlaneGeometry(0.28, 0.28), []);
  const bokehMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: bokehTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [bokehTex]
  );

  const particles = useMemo<ParticleState[]>(() => {
    const arr: ParticleState[] = [];
    for (let i = 0; i < count; i++) {
      const spreadY = (Math.random() - 0.35) * 1.6;
      arr.push({
        baseX: 1.34 + Math.random() * 0.48,
        baseY: MONSTRANCE_HOST_Y + 0.15 + spreadY,
        z: -0.65 + Math.random() * 1.35,
        speed: 0.12 + Math.random() * 0.2,
        life: 2.2 + Math.random() * 2.6,
        phase: Math.random() * 4.5,
        maxScale: 0.45 + Math.random() * 0.9,
        driftY: (Math.random() - 0.35) * 0.18,
        spinSpeed: 0.4 + Math.random() * 0.9,
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    return () => {
      shardGeo.dispose();
      shardMat.dispose();
      bokehGeo.dispose();
      bokehMat.dispose();
      bokehTex.dispose();
    };
  }, [shardGeo, shardMat, bokehGeo, bokehMat, bokehTex]);

  useFrame((state) => {
    const mesh = meshRef.current;
    const bokeh = bokehRef.current;
    if (!mesh || !bokeh) return;

    const t = state.clock.elapsedTime;
    const e = entranceRef.current;
    const s = scrollRef.current;
    const scrollVis = s < 0.45 ? 1 : Math.max(0, 1 - (s - 0.45) / 0.35);

    shardMat.opacity = 0.92 * e * scrollVis;
    shardMat.emissiveIntensity = (0.65 + Math.sin(t * 1.6) * 0.15) * e * scrollVis;
    bokehMat.opacity = 0.48 * e * scrollVis;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const age = ((t + p.phase) % p.life) / p.life;
      const x = p.baseX + age * p.speed * 7.2;
      const y = p.baseY + age * p.driftY + Math.sin(t * 0.8 + p.phase) * 0.04;
      const scaleCurve =
        age < 0.16 ? age / 0.16 : Math.max(0, 1 - (age - 0.16) / 0.84);

      // Depth-of-field: out-of-focus shards further from z=0 grow softer bokeh halos
      const dofBlur = 1.0 + Math.abs(p.z) * 1.35;

      dummy.position.set(x, y, p.z);
      dummy.rotation.set(t * p.spinSpeed * 0.5, t * p.spinSpeed, p.phase);
      const sScale = p.maxScale * scaleCurve;
      dummy.scale.set(sScale, sScale, sScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      const bScale = p.maxScale * scaleCurve * dofBlur;
      dummy.scale.set(bScale, bScale, 1);
      dummy.updateMatrix();
      bokeh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    bokeh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="emissive-light-shards">
      <instancedMesh
        ref={bokehRef}
        args={[bokehGeo, bokehMat, count]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meshRef}
        args={[shardGeo, shardMat, count]}
        frustumCulled={false}
      />
    </group>
  );
}
