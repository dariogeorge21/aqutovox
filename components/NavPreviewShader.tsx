"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface NavPreviewShaderProps {
  imageSrc: string;
  driftX: number;
  driftY: number;
  onReady: () => void;
  onError: () => void;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D uTexPrev;
  uniform sampler2D uTexNext;
  uniform float uProgress;
  uniform float uHasPrev;
  uniform vec2 uDrift;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 driftUv = vUv + uDrift;
    // Slight overscan so drift never shows edges
    vec2 uv = (driftUv - 0.5) * 0.96 + 0.5;
    uv = clamp(uv, 0.0, 1.0);

    float cols = floor(max(uResolution.x / 20.0, 12.0));
    float rows = floor(max(uResolution.y / 20.0, 8.0));
    vec2 cell = floor(vUv * vec2(cols, rows));
    float noise = hash(cell);

    // Square pixel dissolve threshold over 0.6s
    float threshold = smoothstep(noise * 0.65, noise * 0.65 + 0.25, uProgress);

    vec4 nextCol = texture2D(uTexNext, uv);
    vec4 prevCol = uHasPrev > 0.5 ? texture2D(uTexPrev, uv) : vec4(0.28, 0.08, 0.14, 1.0);

    gl_FragColor = mix(prevCol, nextCol, threshold);
  }
`;

export function NavPreviewShader({
  imageSrc,
  driftX,
  driftY,
  onReady,
  onError,
}: NavPreviewShaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    material: THREE.ShaderMaterial;
    geometry: THREE.PlaneGeometry;
    scene: THREE.Scene;
    camera: THREE.OrthographicCamera;
    currentTex: THREE.Texture | null;
    prevTex: THREE.Texture | null;
    progress: number;
    animStart: number;
    rafId: number;
    activeSrc: string;
    disposed: boolean;
  } | null>(null);
  const driftRef = useRef({ x: driftX, y: driftY });

  useEffect(() => {
    driftRef.current = { x: driftX, y: driftY };
  }, [driftX, driftY]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      onError();
      return;
    }

    const width = container.clientWidth || 840;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);

    const emptyTex = new THREE.DataTexture(new Uint8Array([72, 20, 36, 255]), 1, 1);
    emptyTex.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTexPrev: { value: emptyTex },
        uTexNext: { value: emptyTex },
        uProgress: { value: 0 },
        uHasPrev: { value: 0 },
        uDrift: { value: new THREE.Vector2(0, 0) },
        uResolution: { value: new THREE.Vector2(width, height) },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const st = {
      renderer,
      material,
      geometry,
      scene,
      camera,
      currentTex: null as THREE.Texture | null,
      prevTex: null as THREE.Texture | null,
      progress: 0,
      animStart: performance.now(),
      rafId: 0,
      activeSrc: "",
      disposed: false,
    };
    stateRef.current = st;

    const onResize = () => {
      if (st.disposed || !container) return;
      const w = container.clientWidth || 840;
      const h = container.clientHeight || 420;
      renderer.setSize(w, h);
      material.uniforms.uResolution.value.set(w, h);
    };
    window.addEventListener("resize", onResize);

    const renderLoop = (now: number) => {
      if (st.disposed) return;
      const elapsed = (now - st.animStart) / 600;
      st.progress = Math.min(1, Math.max(0, elapsed));
      material.uniforms.uProgress.value = st.progress;
      material.uniforms.uDrift.value.set(driftRef.current.x, driftRef.current.y);
      renderer.render(scene, camera);
      st.rafId = requestAnimationFrame(renderLoop);
    };
    st.rafId = requestAnimationFrame(renderLoop);

    onReady();

    return () => {
      st.disposed = true;
      cancelAnimationFrame(st.rafId);
      window.removeEventListener("resize", onResize);
      st.currentTex?.dispose();
      st.prevTex?.dispose();
      emptyTex.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      stateRef.current = null;
    };
  }, [onReady, onError]);

  useEffect(() => {
    const st = stateRef.current;
    if (!st || st.disposed || st.activeSrc === imageSrc) return;
    st.activeSrc = imageSrc;

    const loader = new THREE.TextureLoader();
    loader.load(
      imageSrc,
      (tex) => {
        if (st.disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;

        st.prevTex?.dispose();
        st.prevTex = st.currentTex;
        st.currentTex = tex;

        if (st.prevTex) {
          st.material.uniforms.uTexPrev.value = st.prevTex;
          st.material.uniforms.uHasPrev.value = 1;
        } else {
          st.material.uniforms.uHasPrev.value = 0;
        }
        st.material.uniforms.uTexNext.value = tex;
        st.progress = 0;
        st.animStart = performance.now();
      },
      undefined,
      () => {
        onError();
      }
    );
  }, [imageSrc, onError]);

  return <div ref={containerRef} className="w-full h-full" />;
}
