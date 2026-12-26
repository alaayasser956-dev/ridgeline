import * as THREE from "three";

/** Procedural colour, normal and roughness maps drawn to canvas. No image files. */
export type MapSet = {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
};
export type TextureName = "brick" | "slate" | "timber" | "clay" | "zinc" | "stone";

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Tileable value noise over the unit square with fx by fy cells. */
function noise(u: number, v: number, fx: number, fy: number, s: number) {
  const x = u * fx;
  const y = v * fy;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let tx = x - xi;
  let ty = y - yi;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const x0 = ((xi % fx) + fx) % fx;
  const x1 = (x0 + 1) % fx;
  const y0 = ((yi % fy) + fy) % fy;
  const y1 = (y0 + 1) % fy;
  const a = hash(x0, y0, s);
  const b = hash(x1, y0, s);
  const c = hash(x0, y1, s);
  const d = hash(x1, y1, s);
  return a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
}
function fbm(u: number, v: number, fx: number, fy: number, s: number, oct: number) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise(u, v, fx << i, fy << i, s + i);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** out = [r, g, b (0-255), height (0-1), roughness (0-1)] */
type Painter = (u: number, v: number, out: number[]) => void;

const painters: Record<TextureName, { size: number; relief: number; paint: Painter }> = {
  // 2.7m square: 12 stretchers by 36 courses.
  brick: {
    size: 1024,
    relief: 5,
    paint(u, v, o) {
      const wob = (noise(u, v, 90, 90, 3) - 0.5) * 0.05;
      const y = v * 36;
      const row = Math.floor(y);
      const x = u * 12 + (row % 2) * 0.5;
      const col = Math.floor(x) % 12;
      const fx = (x - Math.floor(x)) * 0.225;
      const fy = (y - row) * 0.075;
      const edge = Math.min(fx, 0.225 - fx, fy, 0.075 - fy) + wob * 0.02;
      const k = smooth(0.0035, 0.0068, edge);
      const id = hash(col, row, 11);
      const id2 = hash(col, row, 29);
      const grain = fbm(u, v, 60, 60, 5, 3);
      const stain = fbm(u, v, 5, 5, 17, 3);
      let l = 0.93 + (id - 0.5) * 0.1 + (grain - 0.5) * 0.16 + (stain - 0.5) * 0.07;
      if (id2 > 0.95) l *= 0.92;
      const warm = (id2 - 0.5) * 9;
      const m = 0.93 + (grain - 0.5) * 0.16;
      o[0] = (232 + warm * 0.5) * l * k + 236 * m * (1 - k);
      o[1] = (219 - warm * 0.2) * l * k + 231 * m * (1 - k);
      o[2] = (198 - warm) * l * k + 221 * m * (1 - k);
      o[3] = k * (0.75 + id * 0.12) + grain * 0.14;
      o[4] = 0.9 + (grain - 0.5) * 0.12;
    },
  },
  // Riven face: soft layered ridges, near neutral so instance colour sets the hue.
  slate: {
    size: 512,
    relief: 2.1,
    paint(u, v, o) {
      const w = fbm(u, v, 4, 3, 1, 3);
      const layers = fbm(u + w * 0.12, v + w * 0.2, 5, 9, 7, 5);
      const step = Math.abs(((layers * 7) % 1) - 0.5) * 2;
      const fine = noise(u, v, 128, 170, 9);
      const h = layers * 0.7 + step * 0.13 + fine * 0.06;
      const l = 0.88 + (h - 0.5) * 0.26 + (fine - 0.5) * 0.05;
      o[0] = 255 * l * 0.985;
      o[1] = 255 * l;
      o[2] = 255 * l * 1.01;
      o[3] = h;
      o[4] = 0.6 + (0.5 - layers) * 0.4 + (fine - 0.5) * 0.12;
    },
  },
  // Grain runs along v.
  timber: {
    size: 512,
    relief: 1.6,
    paint(u, v, o) {
      const bend = fbm(u, v, 3, 2, 21, 2) * 0.16;
      const rings = noise(u + bend, v, 26, 2, 5);
      const fibre = noise(u + bend * 0.4, v, 170, 6, 8);
      const tone = fbm(u, v, 3, 3, 31, 2);
      const l = 0.92 + (rings - 0.5) * 0.17 + (fibre - 0.5) * 0.14 + (tone - 0.5) * 0.12;
      o[0] = 232 * l;
      o[1] = 209 * l * (0.985 + rings * 0.02);
      o[2] = 177 * l * (0.96 + rings * 0.05);
      o[3] = fibre * 0.5 + rings * 0.4;
      o[4] = 0.78 + (fibre - 0.5) * 0.16;
    },
  },
  clay: {
    size: 512,
    relief: 1.4,
    paint(u, v, o) {
      const cloud = fbm(u, v, 3, 3, 41, 4);
      const grit = noise(u, v, 200, 200, 43);
      const fleck = grit > 0.93 ? 0.88 : 1;
      const l = (0.88 + (cloud - 0.5) * 0.34 + (grit - 0.5) * 0.1) * fleck;
      o[0] = 255 * l;
      o[1] = 252 * l * (0.97 + cloud * 0.05);
      o[2] = 248 * l * (0.95 + cloud * 0.08);
      o[3] = grit * 0.4 + cloud * 0.4;
      o[4] = 0.78 + (cloud - 0.5) * 0.3;
    },
  },
  // Pre-weathered zinc: soft clouding with a slight ripple along the sheet.
  zinc: {
    size: 512,
    relief: 1.1,
    paint(u, v, o) {
      const cloud = fbm(u, v, 3, 2, 51, 4);
      const roll = noise(u, v, 90, 3, 53);
      const l = 0.94 + (cloud - 0.5) * 0.075 + (roll - 0.5) * 0.03;
      o[0] = 250 * l;
      o[1] = 253 * l;
      o[2] = 255 * l;
      o[3] = cloud * 0.75 + roll * 0.05;
      o[4] = 0.48 + (cloud - 0.5) * 0.14;
    },
  },
  stone: {
    size: 256,
    relief: 1,
    paint(u, v, o) {
      const c = fbm(u, v, 4, 4, 61, 4);
      const g = noise(u, v, 110, 110, 63);
      const l = 0.95 + (c - 0.5) * 0.14 + (g - 0.5) * 0.07;
      o[0] = 255 * l;
      o[1] = 253 * l;
      o[2] = 248 * l;
      o[3] = g * 0.5 + c * 0.3;
      o[4] = 0.84 + (g - 0.5) * 0.14;
    },
  },
};

function canvasTexture(data: Uint8ClampedArray<ArrayBuffer>, size: number, srgb: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.putImageData(new ImageData(data, size, size), 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function paintSet(name: TextureName, low: boolean): MapSet {
  const spec = painters[name];
  const size = low ? spec.size / 2 : spec.size;
  const n = size * size;
  const col = new Uint8ClampedArray(n * 4);
  const rough = new Uint8ClampedArray(n * 4);
  const norm = new Uint8ClampedArray(n * 4);
  const height = new Float32Array(n);
  const o = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      // Canvas rows run top down; texture v runs bottom up.
      spec.paint((x + 0.5) / size, 1 - (y + 0.5) / size, o);
      const j = i * 4;
      col[j] = o[0];
      col[j + 1] = o[1];
      col[j + 2] = o[2];
      height[i] = o[3];
      rough[j] = rough[j + 1] = rough[j + 2] = o[4] * 255;
      col[j + 3] = rough[j + 3] = norm[j + 3] = 255;
    }
  }
  const k = spec.relief * (size / spec.size);
  for (let y = 0, i = 0; y < size; y++) {
    const up = ((y + size - 1) % size) * size;
    const down = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++, i++) {
      const dx = (height[y * size + ((x + size - 1) % size)] - height[y * size + ((x + 1) % size)]) * k;
      const dy = (height[down + x] - height[up + x]) * k;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const j = i * 4;
      norm[j] = (dx * inv * 0.5 + 0.5) * 255;
      norm[j + 1] = (dy * inv * 0.5 + 0.5) * 255;
      norm[j + 2] = (inv * 0.5 + 0.5) * 255;
    }
  }
  return {
    map: canvasTexture(col, size, true),
    normalMap: canvasTexture(norm, size, false),
    roughnessMap: canvasTexture(rough, size, false),
  };
}

/* The hero and materials canvases share one painted copy; the last user frees it. */
const cache = new Map<string, { set: MapSet; users: number }>();

export function acquireTextures(name: TextureName, low: boolean): MapSet {
  const key = `${name}${low ? "-low" : ""}`;
  let entry = cache.get(key);
  if (!entry) cache.set(key, (entry = { set: paintSet(name, low), users: 0 }));
  entry.users++;
  return entry.set;
}

export function releaseTextures(name: TextureName, low: boolean) {
  const key = `${name}${low ? "-low" : ""}`;
  const entry = cache.get(key);
  if (!entry || --entry.users > 0) return;
  Object.values(entry.set).forEach((t) => t.dispose());
  cache.delete(key);
}

/** Soft contact shadow for the footprint, alpha only. Each rect is [x0, x1, z0, z1]. */
export function contactShadowTexture(rects: number[][], plane: number) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const data = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const X = ((x + 0.5) / size - 0.5) * plane;
      const Z = ((y + 0.5) / size - 0.5) * plane;
      const away = (dx: number, dz: number) =>
        Math.min(
          ...rects.map(([x0, x1, z0, z1]) =>
            Math.hypot(Math.max(x0 + dx - X, X - x1 - dx, 0), Math.max(z0 + dz - Z, Z - z1 - dz, 0)),
          ),
        );
      // Tight line where the walls meet the ground, a wider halo, and a soft
      // lobe falling away from the key light.
      const a =
        0.42 * Math.exp(-away(0, 0) / 0.2) +
        0.2 * Math.exp(-((away(0, 0) / 1.3) ** 2)) +
        0.13 * Math.exp(-((away(1.3, -1.5) / 2.3) ** 2));
      data.data[(y * size + x) * 4 + 3] = a * 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return new THREE.CanvasTexture(canvas);
}
