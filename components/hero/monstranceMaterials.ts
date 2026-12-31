import * as THREE from "three";

/**
 * Generates a subtle procedural roughness map (0.24–0.42 range mapped around 0.32)
 * so the antique gold catches organic candlelight reflections without flat uniformity.
 */
export function createGoldRoughnessTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Deterministic seeded noise for crisp repeatability
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < size; y++) {
      const streak = Math.sin(y * 0.19) * 6;
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const fine = (rand() - 0.5) * 18;
        const wave = Math.cos(x * 0.09 + y * 0.06) * 8;
        // Centered near 82/255 (~0.32 roughness)
        const v = Math.max(54, Math.min(115, Math.round(82 + streak + wave + fine)));
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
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

/**
 * Generates a small procedural studio/chapel PMREM environment map on the GPU.
 * No remote HDR file required.
 */
export function createProceduralEnvironment(
  renderer: THREE.WebGLRenderer
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#1a100c");

  const geo = new THREE.PlaneGeometry(1, 1);

  const panels: {
    color: string;
    intensity: number;
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
  }[] = [
    // Warm key panel from top-right (matching LightBeams direction)
    {
      color: "#ffe4b5",
      intensity: 4.2,
      pos: [6, 5, 4],
      rot: [0.35, -0.75, 0],
      scale: [7, 8, 1],
    },
    // Soft amber rim on left
    {
      color: "#c8963e",
      intensity: 1.8,
      pos: [-7, 2, 2],
      rot: [0, 1.1, 0],
      scale: [5, 7, 1],
    },
    // Faint warm overhead bounce
    {
      color: "#f7f2e9",
      intensity: 1.4,
      pos: [0, 8, 3],
      rot: [Math.PI / 2.2, 0, 0],
      scale: [9, 6, 1],
    },
    // Deep burgundy lower bounce for chapel warmth
    {
      color: "#681f35",
      intensity: 1.1,
      pos: [0, -6, 2],
      rot: [-Math.PI / 2.2, 0, 0],
      scale: [12, 8, 1],
    },
    // Subtle front specular strip for crisp torus/ray edges
    {
      color: "#fff1d6",
      intensity: 2.0,
      pos: [2, 1.5, 8],
      rot: [0, -0.25, 0],
      scale: [3, 9, 1],
    },
  ];

  const mats: THREE.MeshBasicMaterial[] = [];
  for (const p of panels) {
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }

  const rt = pmrem.fromScene(envScene, 0.04);

  geo.dispose();
  mats.forEach((m) => m.dispose());
  pmrem.dispose();

  return rt.texture;
}

/**
 * Generates the Host surface texture: solid cream disc with a fine engraved cross.
 */
export function createHostTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#F7F2E9";
    ctx.fillRect(0, 0, size, size);

    // Subtle wafer tone depth (very gentle, flat and reverent)
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0, "rgba(255, 252, 245, 0.25)");
    grad.addColorStop(1, "rgba(200, 175, 140, 0.16)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Fine engraved central cross
    const cx = size / 2;
    const cy = size / 2;
    const strokeW = Math.max(4, size * 0.012);
    const vHalf = size * 0.22;
    const hHalf = size * 0.15;

    ctx.strokeStyle = "#2A1F18";
    ctx.lineWidth = strokeW;
    ctx.lineCap = "square";

    ctx.beginPath();
    ctx.moveTo(cx, cy - vHalf);
    ctx.lineTo(cx, cy + vHalf);
    ctx.moveTo(cx - hHalf, cy - size * 0.015);
    ctx.lineTo(cx + hHalf, cy - size * 0.015);
    ctx.stroke();

    // Very subtle inner rim line
    ctx.strokeStyle = "rgba(180, 155, 120, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
