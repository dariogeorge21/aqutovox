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

const FRAG = `
  precision mediump float;
  uniform float uProgress;
  uniform float uStacked;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    if (uProgress <= 0.001) discard;
    if (uProgress >= 0.999) {
      gl_FragColor = vec4(0.4078, 0.1216, 0.2078, 1.0); // #681F35
      return;
    }

    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    // Mixed-size grid blocks (multi-scale square cells)
    float cellLarge = 14.0;
    float cellMid = 28.0;
    float cellSmall = 52.0;

    vec2 gL = floor(vUv * aspect * cellLarge);
    vec2 gM = floor(vUv * aspect * cellMid);
    vec2 gS = floor(vUv * aspect * cellSmall);

    float hL = hash(gL);
    float hM = hash(gM + 17.3);
    float hS = hash(gS + 41.7);

    // Combine block scales for organic mixed-size stepping
    float pick = step(0.45, hL);
    float cellNoise = mix(hM, hS, step(0.65, hM));
    cellNoise = mix(hL, cellNoise, pick);

    // Spatial distance threshold:
    // Desktop: right and outer edges inward (protecting center Host longest)
    // Mobile/stacked: top and bottom edges inward
    float edgeBias;
    if (uStacked > 0.5) {
      float fromTopBot = 1.0 - abs(vUv.y - 0.5) * 2.0; // 0 at top/bottom, 1 at center
      edgeBias = fromTopBot;
    } else {
      float fromRight = 1.0 - vUv.x; // 0 on right, 1 on left
      float fromOuter = 1.0 - max(abs(vUv.x - 0.5) * 1.9, abs(vUv.y - 0.48) * 1.85);
      fromOuter = clamp(fromOuter, 0.0, 1.0);
      edgeBias = min(fromRight * 0.92, fromOuter * 0.95);
    }

    // Reserve Host center as the final region to be covered
    vec2 center = vec2(0.5, 0.48);
    float hostDist = length((vUv - center) * aspect);
    float hostProtect = smoothstep(0.08, 0.24, hostDist);
    float arrival = clamp(edgeBias * 0.72 + cellNoise * 0.28 + (1.0 - hostProtect) * 0.28, 0.0, 1.0);

    // Front edge flashes gold briefly, then settles into burgundy #681F35
    float p = uProgress * 1.24;
    if (p < arrival) discard;

    float age = clamp((p - arrival) / 0.14, 0.0, 1.0);
    vec3 gold = vec3(0.7843, 0.5882, 0.2431);     // #C8963E
    vec3 burgundy = vec3(0.4078, 0.1216, 0.2078); // #681F35
    vec3 col = mix(gold, burgundy, smoothstep(0.0, 0.75, age));

    gl_FragColor = vec4(col, 1.0);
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
        antialias: false,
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
        uResolution: { value: new THREE.Vector2(w, h) },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    let rafId = 0;
    let lastP = -1;

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      renderer.setSize(nw, nh);
      mat.uniforms.uResolution.value.set(nw, nh);
      renderer.render(scene, camera);
    };
    window.addEventListener("resize", onResize);

    const tick = () => {
      const s = scrollRef.current;
      // 45% -> 90% scroll maps to 0 -> 1 pixel fill progress
      const p = Math.max(0, Math.min(1, (s - 0.45) / 0.45));
      mat.uniforms.uStacked.value = isStacked ? 1 : 0;
      if (Math.abs(p - lastP) > 0.0005) {
        lastP = p;
        mat.uniforms.uProgress.value = p;
        renderer.render(scene, camera);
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
