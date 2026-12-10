import * as THREE from "three";

interface YarnTextureBundle {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  linenColorMap: THREE.CanvasTexture;
  linenNormalMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
}

let cachedBundle: YarnTextureBundle | null = null;
const materialCache = new Map<string, THREE.MeshPhysicalMaterial>();

function createTwistedYarnNormalCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic pseudo-random for micro wool fibres
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      // Diagonal 2-ply twist along U (tube length) and V (circumference)
      const twistPhase = (u * 10.0 + v * 2.0) * Math.PI * 2.0;
      const plyWave = Math.sin(twistPhase);
      const plyDerivU = Math.cos(twistPhase) * 0.55;
      const plyDerivV = Math.cos(twistPhase) * 0.38;

      // Fine spun sub-fibres running parallel to ply twist
      const subPhase = (u * 28.0 + v * 6.0) * Math.PI * 2.0;
      const fibreNoise = (hash(x, y) - 0.5) * 0.18 + Math.cos(subPhase) * 0.16;

      const nx = -plyDerivU - fibreNoise * 0.3;
      const ny = -plyDerivV - fibreNoise * 0.3;
      const nz = 1.0 + plyWave * 0.15;

      const len = Math.hypot(nx, ny, nz) || 1;
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createYarnRoughnessCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const twist = Math.sin((u * 10 + v * 2) * Math.PI * 2) * 0.5 + 0.5;
      const fuzz =
        Math.sin(x * 0.8 + y * 1.3) * 0.5 +
        Math.cos(x * 1.9 - y * 0.7) * 0.5;
      const val = Math.max(195, Math.min(255, Math.round(220 + twist * 22 + fuzz * 12)));
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createLinenCanvases(size = 256): {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
} {
  const color = document.createElement("canvas");
  const normal = document.createElement("canvas");
  color.width = normal.width = size;
  color.height = normal.height = size;

  const cCtx = color.getContext("2d");
  const nCtx = normal.getContext("2d");
  if (!cCtx || !nCtx) return { color, normal };

  const cImg = cCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 64);
      const weft = Math.sin((y / size) * Math.PI * 64);
      const checker = ((Math.floor(x / 4) + Math.floor(y / 4)) & 1) === 0;
      const weave = checker ? warp : weft;
      const grain = Math.sin(x * 0.37 + y * 0.91) * 0.5 + 0.5;

      const idx = (y * size + x) * 4;
      // Warm vanilla ivory #FFF5E8 modulated softly by weave
      const shade = 1.0 - (weave * 0.018 + grain * 0.015);
      cImg.data[idx] = Math.round(255 * shade);
      cImg.data[idx + 1] = Math.round(245 * shade);
      cImg.data[idx + 2] = Math.round(232 * shade);
      cImg.data[idx + 3] = 255;

      const nx = checker ? Math.cos((x / size) * Math.PI * 64) * 0.16 : 0;
      const ny = !checker ? Math.cos((y / size) * Math.PI * 64) * 0.16 : 0;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = 250;
      nImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  return { color, normal };
}

function createWoodCanvas(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const ring = Math.sin((u * 14 + Math.sin(v * Math.PI * 4) * 0.7) * Math.PI * 2) * 0.5 + 0.5;
      const pore = Math.sin(v * 90 + u * 12) * 0.05;
      const t = Math.max(0, Math.min(1, ring * 0.75 + 0.15 + pore));
      const idx = (y * size + x) * 4;
      // Warm hand-rubbed walnut-beech blend
      img.data[idx] = Math.round(132 + t * 56);
      img.data[idx + 1] = Math.round(92 + t * 44);
      img.data[idx + 2] = Math.round(68 + t * 32);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getYarnTextureBundle(): YarnTextureBundle {
  if (cachedBundle) return cachedBundle;

  const normalMap = new THREE.CanvasTexture(createTwistedYarnNormalCanvas(256));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 1);

  const roughnessMap = new THREE.CanvasTexture(createYarnRoughnessCanvas(256));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 1);

  const linen = createLinenCanvases(256);
  const linenColorMap = new THREE.CanvasTexture(linen.color);
  linenColorMap.wrapS = THREE.RepeatWrapping;
  linenColorMap.wrapT = THREE.RepeatWrapping;
  linenColorMap.repeat.set(22, 22);
  linenColorMap.colorSpace = THREE.SRGBColorSpace;

  const linenNormalMap = new THREE.CanvasTexture(linen.normal);
  linenNormalMap.wrapS = THREE.RepeatWrapping;
  linenNormalMap.wrapT = THREE.RepeatWrapping;
  linenNormalMap.repeat.set(22, 22);

  const woodMap = new THREE.CanvasTexture(createWoodCanvas(256));
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.colorSpace = THREE.SRGBColorSpace;

  cachedBundle = {
    normalMap,
    roughnessMap,
    linenColorMap,
    linenNormalMap,
    woodMap,
  };
  return cachedBundle;
}

/**
 * Creates a soft, fuzzy, matte physical wool material with subtle backlit wool-fibre
 * Fresnel scattering and twisted ply normal detail.
 */
export function getYarnMaterial(
  colorHex: string,
  options?: { repeatU?: number; repeatV?: number; fuzzIntensity?: number; emissive?: string; emissiveIntensity?: number }
): THREE.MeshPhysicalMaterial {
  const repeatU = options?.repeatU ?? 4;
  const repeatV = options?.repeatV ?? 1;
  const fuzz = options?.fuzzIntensity ?? 0.28;
  const emissive = options?.emissive ?? "#000000";
  const emissiveIntensity = options?.emissiveIntensity ?? 0;

  const key = `${colorHex}_${repeatU}_${repeatV}_${fuzz}_${emissive}_${emissiveIntensity}`;
  const existing = materialCache.get(key);
  if (existing) return existing;

  const bundle = getYarnTextureBundle();
  const normalMap = bundle.normalMap.clone();
  normalMap.repeat.set(repeatU, repeatV);
  normalMap.needsUpdate = true;

  const roughnessMap = bundle.roughnessMap.clone();
  roughnessMap.repeat.set(repeatU, repeatV);
  roughnessMap.needsUpdate = true;

  const baseColor = new THREE.Color(colorHex);
  const sheenColor = baseColor.clone().lerp(new THREE.Color("#FFF5E8"), 0.55);

  const mat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.95,
    sheenRoughness: 0.78,
    sheenColor,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });

  // Inject subtle fuzzy wool halo along grazing edges (simulates tiny stray wool fibres catching light)
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWoolFuzz = { value: fuzz };
    shader.uniforms.uWoolHaloColor = { value: sheenColor };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uWoolFuzz;
        uniform vec3 uWoolHaloColor;`
      )
      .replace(
        "#include <dithering_fragment>",
        `float woolRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.35);
        gl_FragColor.rgb += uWoolHaloColor * woolRim * uWoolFuzz * 0.42;
        #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `wool_${fuzz}`;

  materialCache.set(key, mat);
  return mat;
}
