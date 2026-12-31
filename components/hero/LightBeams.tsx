"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface LightBeamsProps {
  isMobile: boolean;
  entranceRef: React.MutableRefObject<number>;
  scrollRef: React.MutableRefObject<number>;
}

const BEAM_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAGMENT = `
  precision mediump float;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // Soft feathered edges horizontally and vertically — no visible edges, no circular glow
    float across = sin(vUv.x * 3.14159265);
    across = pow(max(across, 0.0), 2.6);

    float along = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float n = noise(vec2(vUv.x * 3.5 + uSeed, vUv.y * 2.2 - uTime * 0.06));
    float n2 = noise(vec2(vUv.x * 7.0 - uSeed, vUv.y * 4.0 - uTime * 0.03));
    float haze = 0.65 + 0.35 * (n * 0.65 + n2 * 0.35);

    vec3 warmGold = vec3(0.86, 0.66, 0.34);
    float alpha = across * along * haze * uOpacity;
    gl_FragColor = vec4(warmGold, alpha);
  }
`;

export function LightBeams({
  isMobile,
  entranceRef,
  scrollRef,
}: LightBeamsProps) {
  const beamMatsRef = useRef<THREE.ShaderMaterial[]>([]);
  const dustRef = useRef<THREE.Points>(null);

  const beams = useMemo(
    () => [
      { pos: [2.1, 2.2, -1.6] as [number, number, number], rotZ: 0.48, w: 1.9, h: 7.5, op: 0.085, seed: 1.1 },
      { pos: [3.2, 2.6, -2.0] as [number, number, number], rotZ: 0.52, w: 2.8, h: 8.6, op: 0.06, seed: 3.4 },
      { pos: [1.3, 2.8, -1.4] as [number, number, number], rotZ: 0.43, w: 1.3, h: 6.8, op: 0.055, seed: 6.2 },
      { pos: [4.1, 1.9, -2.3] as [number, number, number], rotZ: 0.56, w: 2.2, h: 8.2, op: 0.045, seed: 9.7 },
    ],
    []
  );

  const beamGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const beamMats = useMemo(
    () =>
      beams.map(
        (b) =>
          new THREE.ShaderMaterial({
            vertexShader: BEAM_VERTEX,
            fragmentShader: BEAM_FRAGMENT,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uTime: { value: 0 },
              uOpacity: { value: b.op },
              uSeed: { value: b.seed },
            },
          })
      ),
    [beams]
  );

  useEffect(() => {
    beamMatsRef.current = beamMats;
  }, [beamMats]);

  // Floating dust motes (250 desktop, 80 mobile)
  const dustCount = isMobile ? 80 : 250;
  const { dustGeo, dustSpeeds } = useMemo(() => {
    const positions = new Float32Array(dustCount * 3);
    const speeds = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      positions[i * 3 + 2] = -2.2 + Math.random() * 4.2;
      speeds[i] = 0.04 + Math.random() * 0.1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { dustGeo: geo, dustSpeeds: speeds };
  }, [dustCount]);

  const dustMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color("#F3D9A6"),
        size: isMobile ? 0.028 : 0.022,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [isMobile]
  );

  useEffect(() => {
    return () => {
      beamGeo.dispose();
      beamMats.forEach((m) => m.dispose());
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [beamGeo, beamMats, dustGeo, dustMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const e = entranceRef.current;
    const s = scrollRef.current;
    // Fade beams smoothly as burgundy pixel fill takes over (45% -> 90%)
    const scrollFade = s < 0.45 ? 1 : Math.max(0, 1 - (s - 0.45) / 0.45);

    beamMatsRef.current.forEach((mat, i) => {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uOpacity.value = beams[i].op * e * scrollFade;
    });

    const pts = dustRef.current;
    if (pts) {
      const attr = pts.geometry.getAttribute("position") as THREE.BufferAttribute;
      const dt = Math.min(delta, 0.05);
      for (let i = 0; i < dustCount; i++) {
        let y = attr.getY(i) + dustSpeeds[i] * dt;
        let x = attr.getX(i) + Math.sin(t * 0.3 + i) * 0.0006;
        if (y > 3.4) {
          y = -3.4;
          x = (Math.random() - 0.5) * 9.5;
        }
        attr.setXY(i, x, y);
      }
      attr.needsUpdate = true;
      dustMat.opacity = 0.42 * e * scrollFade;
    }
  });

  return (
    <group>
      {beams.map((b, i) => (
        <mesh
          key={i}
          geometry={beamGeo}
          material={beamMats[i]}
          position={b.pos}
          rotation={[0, 0, b.rotZ]}
          scale={[b.w, b.h, 1]}
        />
      ))}
      <points ref={dustRef} geometry={dustGeo} material={dustMat} />
    </group>
  );
}
