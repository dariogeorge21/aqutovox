import * as THREE from "three";

/**
 * Shared procedural texture factory (zero external downloads).
 * Generates PBR bump/roughness maps and soft circular bokeh maps on-device.
 */

function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Soft radial bokeh glow texture for Depth-of-Field light motes and emissive particles.
 */
export function createBokehGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    grad.addColorStop(0.0, "rgba(255, 248, 228, 1.0)");
    grad.addColorStop(0.22, "rgba(245, 206, 130, 0.85)");
    grad.addColorStop(0.52, "rgba(200, 150, 62, 0.28)");
    grad.addColorStop(0.82, "rgba(200, 150, 62, 0.05)");
    grad.addColorStop(1.0, "rgba(200, 150, 62, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural fine brushed-gold bump map for metallic PBR surfaces.
 */
export function createBrushedBumpTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const rand = seededRand(4219);
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      const band = Math.sin(y * 0.27) * 14 + Math.cos(y * 0.09) * 8;
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const grain = (rand() - 0.5) * 26;
        const v = Math.max(0, Math.min(255, Math.round(128 + band + grain)));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural woven cotton bump texture for the 3D oversized shirt PBR sheen material.
 */
export function createFabricWeaveTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const rand = seededRand(9011);
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const warp = Math.sin(x * 1.45) * 16;
        const weft = Math.sin(y * 1.45 + (x % 2) * Math.PI) * 16;
        const micro = (rand() - 0.5) * 14;
        const v = Math.max(0, Math.min(255, Math.round(128 + warp * 0.5 + weft * 0.5 + micro)));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural fine matte velvet/plaster bump texture for the extruded 3D wordmark.
 */
export function createMatteStoneBumpTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const rand = seededRand(7723);
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const n1 = Math.sin(x * 0.14 + y * 0.11) * 12;
        const n2 = (rand() - 0.5) * 28;
        const v = Math.max(0, Math.min(255, Math.round(128 + n1 + n2)));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}
