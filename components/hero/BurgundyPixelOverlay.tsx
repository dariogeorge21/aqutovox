"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface BurgundyPixelOverlayProps {
  scrollRef: React.MutableRefObject<number>;
  isStacked: boolean;
}

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Soft organic atmospheric dissolve shader replacing hard square pixel blocks.
 * Uses layered smooth value noise (FBM) with a warm emissive gold shimmer
 * along the feathered edge before settling cleanly into burgundy (#681F35).
 */
const FRAG = `
  precision mediump float;
  uniform float uProgress;
  uniform float uStacked;
  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    if (uProgress <= 0.001) discard;
    if (uProgress >= 0.999) {
      gl_FragColor = vec4(0.4078, 0.1216, 0.2078, 1.0); // #681F35
      return;
    }

    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 pUv = vUv * aspect;

    // Flowing organic atmospheric veil (no squares)
    float flow = fbm(pUv * 2.6 + vec2(-uTime * 0.05, uTime * 0.025));

    float edgeBias;
    if (uStacked > 0.5) {
      edgeBias = 1.0 - abs(vUv.y - 0.5) * 2.0;
    } else {
      float fromRight = 1.0 - vUv.x;
      float fromOuter = clamp(1.0 - length((vUv - vec2(0.5, 0.48)) * vec2(1.5, 1.7)), 0.0, 1.0);
      edgeBias = min(fromRight * 0.95, fromOuter * 0.95);
    }

    // Protect the Host center longest
    float hostDist = length((vUv - vec2(0.5, 0.48)) * aspect);
    float hostProtect = smoothstep(0.08, 0.34, hostDist);
    float field = edgeBias * 0.62 + flow * 0.34 + (1.0 - hostProtect) * 0.28;

    float threshold = uProgress * 1.38;
    float alpha = smoothstep(field - 0.18, field + 0.08, threshold);
    if (alpha <= 0.002) discard;

    // Warm golden emissive halo along the dissolving edge
    float edgeGlow = smoothstep(field - 0.2, field, threshold) * (1.0 - smoothstep(field, field + 0.14, threshold));
    vec3 gold = vec3(0.84, 0.63, 0.28);
    vec3 burgundy = vec3(0.4078, 0.1216, 0.2078);
    vec3 col = mix(burgundy, gold, edgeGlow * 0.55);

    gl_FragColor = vec4(col, alpha);
  }
`;

export function BurgundyPixelOverlay({
  scrollRef,
  isStacked,
}: BurgundyPixelOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      uniforms: {
        uProgress: { value: 0 },
        uStacked: { value: isStacked ? 1 : 0 },
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    let rafId = 0;
    const startTime = performance.now();

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      renderer.setSize(nw, nh);
      mat.uniforms.uResolution.value.set(nw, nh);
    };
    window.addEventListener("resize", onResize);

    const tick = (now: number) => {
      const s = scrollRef.current;
      const p = Math.max(0, Math.min(1, (s - 0.45) / 0.45));
      mat.uniforms.uStacked.value = isStacked ? 1 : 0;
      mat.uniforms.uProgress.value = p;
      mat.uniforms.uTime.value = (now - startTime) * 0.001;
      if (p > 0.001) {
        renderer.render(scene, camera);
      } else {
        renderer.clear();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollRef, isStacked]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 w-full h-full"
    />
  );
}
