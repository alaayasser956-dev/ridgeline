import * as THREE from "three";
import type { RoofMaterial } from "@/content/site";
import { box, boxUV, extrudeX, Instances, PartBin } from "./geometry";
import type { HouseMaterials } from "./materials";
import { APEX, CHIMNEY, COS, EAVE_Z, N, PITCH, rng, roofY, SIN, slopeAt, slopeTop, TAN, VERGE_X } from "./dims";

/**
 * Slope space: x along the ridge, y square to the slope, z down the slope from
 * the ridge. These matrices take it to house space for the front and back.
 */
const slope = [1, -1].map((side) =>
  new THREE.Matrix4()
    .makeTranslation(0, APEX, 0)
    .multiply(new THREE.Matrix4().makeRotationY(side === 1 ? 0 : Math.PI))
    .multiply(new THREE.Matrix4().makeRotationX(PITCH)),
);

/** The opening each layer leaves for the chimney, in slope space. */
const hole = (side: number, n: number, gap = 0.02) => ({
  x0: (side === 0 ? CHIMNEY.x : -CHIMNEY.x) - CHIMNEY.w / 2 - gap,
  x1: (side === 0 ? CHIMNEY.x : -CHIMNEY.x) + CHIMNEY.w / 2 + gap,
  z: slopeAt(n, CHIMNEY.d / 2 + gap),
});

/** Splits an x-run around the opening if the strip z0..z1 crosses it. */
function runs(x0: number, x1: number, z0: number, h: ReturnType<typeof hole>): [number, number][] {
  if (z0 >= h.z || x1 <= h.x0 || x0 >= h.x1) return [[x0, x1]];
  const out: [number, number][] = [];
  if (x0 < h.x0) out.push([x0, h.x0]);
  if (x1 > h.x1) out.push([h.x1, x1]);
  return out;
}

const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const place = (
  side: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0,
) =>
  new THREE.Matrix4()
    .compose(new THREE.Vector3(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
    .premultiply(slope[side]);

/* ------------------------------------------------------------------ 1 */
export function buildRafters(mat: THREE.Material) {
  const group = new THREE.Group();
  const depth = 0.15;
  const eave = EAVE_Z - 0.012;
  // Plumb-cut at both ends, so pairs meet cleanly at the ridge board.
  const a = slopeAt(0, 0.022);
  const b = slopeAt(0, eave);
  const shape = new THREE.Shape([
    new THREE.Vector2(a, 0),
    new THREE.Vector2(b, 0),
    new THREE.Vector2(slopeAt(depth, eave), depth),
    new THREE.Vector2(slopeAt(depth, 0.022), depth),
  ]);
  const w = 0.05;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: w - 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelOffset: -0.004, bevelSegments: 1,
  });
  g.translate(0, 0, -(w - 0.008) / 2);
  g.rotateY(-Math.PI / 2); // shape x becomes z

  const rafters = new Instances();
  const ties = new Instances();
  const reach = 4.12;
  const count = 21;
  const step = (reach * 2) / (count - 1);
  const tieY = APEX - 1.02;
  const tieHalf = (APEX - tieY) / TAN - 0.05;
  const tie = box(-0.02, 0.02, -0.05, 0.05, -tieHalf, tieHalf, 0.004);
  for (let i = 0; i < count; i++) {
    const x = -reach + i * step;
    let inHole = false;
    for (const side of [0, 1]) {
      const h = hole(side, 0, 0.05);
      const lx = side === 0 ? x : -x;
      if (lx > h.x0 && lx < h.x1) {
        inHole = true;
        const start = h.z + 0.06;
        const s = (b - start) / (b - a);
        rafters.push(place(side, lx, 0, start - a * s, 1, 1, s));
      } else rafters.push(place(side, lx, 0, 0));
    }
    if (!inHole) ties.push(new THREE.Matrix4().makeTranslation(x + 0.047, tieY, 0));
  }
  group.add(rafters.build(boxUV(g, 0.5, "z"), mat));
  group.add(ties.build(boxUV(tie, 0.5, "z"), mat));

  // Ridge board, split for the chimney, and trimmers around the opening
  const bin = new PartBin<"t">();
  const h = hole(0, 0, 0.05);
  const y0 = APEX - 0.05;
  const y1 = APEX + 0.17;
  bin.add("t", box(-reach - 0.04, h.x0, y0, y1, -0.02, 0.02, 0.004));
  bin.add("t", box(h.x1, reach + 0.04, y0, y1, -0.02, 0.02, 0.004));
  const below = Math.floor((h.x0 + reach) / step) * step - reach;
  const above = Math.ceil((h.x1 + reach) / step) * step - reach;
  for (const side of [0, 1]) {
    const [l, r] = side === 0 ? [below, above] : [-above, -below];
    const hz = hole(side, 0, 0.05).z;
    bin.add("t", box(l + 0.025, r - 0.025, 0.004, 0.146, hz, hz + 0.05, 0.004), slope[side]);
  }
  group.add(bin.build({ t: mat }, { t: 0.5 }, { t: "x" }));
  return group;
}

/* ------------------------------------------------------------------ 2 */
export function buildMembrane(mat: THREE.Material) {
  const bin = new PartBin<"m">();
  const n = N.membrane;
  const top = slopeTop(n) + 0.004;
  const end = slopeAt(n, EAVE_Z + 0.03);
  const strips = 4;
  const lap = 0.13;
  const step = (end - top) / strips;
  for (const side of [0, 1]) {
    const h = hole(side, n);
    for (let i = 0; i < strips; i++) {
      // Each upper strip laps over the one below it.
      const z0 = top + i * step;
      const z1 = Math.min(end, z0 + step + lap);
      const y = n + (strips - 1 - i) * 0.0012;
      const X = VERGE_X - 0.01;
      for (const [a, b] of runs(-X, X, z0, h)) bin.add("m", box(a, b, y, y + 0.003, z0, z1), slope[side]);
      if (z0 < h.z && z1 > h.z) bin.add("m", box(h.x0, h.x1, y, y + 0.003, h.z, z1), slope[side]);
    }
  }
  const group = bin.build({ m: mat });
  group.children.forEach((c) => (c.renderOrder = 1));
  return group;
}

/* ------------------------------------------------------------------ 3 */
export function buildBattens(mat: THREE.Material, gauge: number) {
  const inst = new Instances();
  const X = VERGE_X - 0.035;
  const g = boxUV(box(-X, X, 0, 0.026, -0.022, 0.022), 0.5, "x");
  const end = slopeAt(N.batten, EAVE_Z + 0.01);
  for (const side of [0, 1]) {
    const h = hole(side, N.batten);
    for (let z = end - 0.03; z > slopeTop(N.batten) + 0.06; z -= gauge)
      for (const [a, b] of runs(-X, X, z - 0.022, h))
        inst.push(place(side, (a + b) / 2, N.batten, z, (b - a) / (X * 2), 1, 1));
  }
  const group = new THREE.Group();
  group.add(inst.build(g, mat));
  return group;
}

/* ------------------------------------------------------------------ 4 */
type TileSpec = {
  width: number; // cover width
  gauge: number; // visible length
  length: number;
  thick: number;
  lift: number; // how far the tail sits above the head
  stagger: boolean;
  geometry: THREE.BufferGeometry;
  tone: (r: () => number) => THREE.Color;
};

/** Darkens the strip just under the course above, and everything it hides. */
const contactShade = (d: number, gauge: number) =>
  d <= gauge - 0.075 ? 1 : d <= gauge ? 1 - ((d - gauge + 0.075) / 0.075) * 0.5 : 0.4;

function slateGeometry(w: number, len: number, t: number, gauge: number) {
  const stops = [0, 0.007, gauge - 0.075, gauge - 0.02, gauge, len];
  const src = new THREE.BoxGeometry(w - 0.005, t, len, 1, 1, stops.length - 1);
  const p = src.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.round((0.5 - p.getZ(i) / len) * (stops.length - 1));
    const d = stops[k];
    const upper = p.getY(i) > 0;
    p.setZ(i, -d);
    p.setY(i, upper ? (k === 0 ? t * 0.55 : t) : 0);
    col.fill(contactShade(d, gauge), i * 3, i * 3 + 3);
  }
  src.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const g = boxUV(src, 0.6);
  g.computeVertexNormals();
  return g;
}

/** Curved clay pantile: a full roll that hooks over its neighbour. */
function pantileGeometry(w: number, len: number, t: number, gauge: number, low: boolean) {
  const nu = low ? 9 : 14;
  const stops = [0, 0.01, gauge - 0.075, gauge, len];
  const over = 1.13;
  const height = (u: number) => {
    const a = u * Math.PI * 2;
    return 0.026 * (1 - Math.cos(a)) + 0.007 * Math.sin(a * 2);
  };
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const top of [1, 0]) {
    for (let k = 0; k < stops.length; k++)
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * over;
        const s = contactShade(stops[k], gauge);
        pos.push((u - 0.5) * w, height(u) + (top ? (k === 0 ? t * 0.6 : t) : 0) + (u > 1 ? t * 0.4 : 0), -stops[k]);
        uv.push((u * w * 1.3) / 0.7, stops[k] / 0.7);
        col.push(s, s, s);
      }
  }
  const row = nu + 1;
  const base = row * stops.length;
  for (let k = 0; k < stops.length - 1; k++)
    for (let i = 0; i < nu; i++) {
      const a = k * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  // Tail face and both long edges, with their own vertices so the edge stays crisp.
  const quad = (q: number[]) => {
    const s = pos.length / 3;
    q.forEach((v) => {
      pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      uv.push(uv[v * 2], uv[v * 2 + 1]);
      col.push(col[v * 3] * 0.9, col[v * 3] * 0.9, col[v * 3] * 0.9);
    });
    idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  };
  for (let i = 0; i < nu; i++) quad([base + i, base + i + 1, i + 1, i]);
  for (let k = 0; k < stops.length - 1; k++) {
    const a = k * row;
    quad([base + a + nu, base + a + row + nu, a + row + nu, a + nu]);
    quad([base + a + row, base + a, a, a + row]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const GAUGE = { full: 0.21, low: 0.29 };

function tileSpec(kind: "slate" | "clay", low: boolean, worn: boolean): TileSpec {
  const span = VERGE_X * 2;
  if (kind === "slate") {
    const width = span / (low ? 27 : 37);
    const gauge = low ? GAUGE.low : GAUGE.full;
    const length = gauge * 2 + 0.05;
    const thick = low ? 0.013 : 0.011;
    return {
      width, gauge, length, thick, lift: thick * 2.1, stagger: true,
      geometry: slateGeometry(width, length, thick, gauge),
      tone: (r) => {
        const c = new THREE.Color();
        const v = r();
        const pick = r();
        if (worn) {
          // Faded: greyer, paler and far less even.
          const l = 0.29 + v * 0.17;
          c.setHSL(pick > 0.6 ? 0.12 : 0.55, 0.03 + r() * 0.05, l, THREE.SRGBColorSpace);
          return c;
        }
        const h = pick > 0.92 ? 0.66 : 0.585 + r() * 0.02;
        return c.setHSL(h, 0.075 + r() * 0.03, 0.375 + (v - 0.5) * 0.075, THREE.SRGBColorSpace);
      },
    };
  }
  const width = span / (low ? 30 : 40);
  const gauge = low ? 0.34 : 0.29;
  const length = gauge + 0.075;
  const thick = 0.013;
  return {
    width, gauge, length, thick, lift: 0.03, stagger: false,
    geometry: pantileGeometry(width, length, thick, gauge, low),
    tone: (r) => {
      const v = r();
      const c = new THREE.Color();
      return worn
        ? c.setHSL(0.055 + r() * 0.03, 0.14 + r() * 0.13, 0.32 + v * 0.17, THREE.SRGBColorSpace)
        : c.setHSL(0.045 + r() * 0.014, 0.36 + r() * 0.07, 0.52 + (v - 0.5) * 0.08, THREE.SRGBColorSpace);
    },
  };
}

const MOSSY = new THREE.Color().setHSL(0.18, 0.2, 0.26, THREE.SRGBColorSpace);

export function buildCover(
  kind: RoofMaterial, mats: HouseMaterials, opts: { low: boolean; worn: boolean },
) {
  const { low, worn } = opts;
  const group = new THREE.Group();
  if (kind === "zinc") {
    group.add(...zinc(mats.cover.zinc));
    return group;
  }
  const spec = tileSpec(kind, low, worn);
  const r = rng(kind === "slate" ? 7 : 19);
  const wear = rng(101);
  const inst = new Instances();
  const moss: { side: number; x: number; z: number; y: number; s: number }[] = [];
  const n = N.cover;
  const top = slopeTop(n) + 0.012;
  const end = slopeAt(n, EAVE_Z + 0.06);
  const tilt = -Math.atan(spec.lift / spec.length);

  for (const side of [0, 1]) {
    const h = hole(side, n);
    let row = 0;
    for (let tail = end; tail > top + 0.05; tail -= spec.gauge, row++) {
      const shift = spec.stagger && row % 2 ? spec.width / 2 : 0;
      for (let x = -VERGE_X - shift; x < VERGE_X - 0.02; x += spec.width) {
        const tone = spec.tone(r);
        const jitter = [r(), r(), r(), r(), r()].map((v) => v - 0.5);
        const [w1, w2, w3, w4] = [wear(), wear(), wear(), wear()];
        const a = Math.max(x, -VERGE_X);
        const b = Math.min(x + spec.width, VERGE_X);
        if (tail < h.z && a >= h.x0 && b <= h.x1) continue;
        for (const [l, rr] of tail < h.z ? runs(a, b, tail - spec.gauge, h) : [[a, b] as [number, number]]) {
          if (rr - l < 0.025) continue;
          let head = Math.max(tail - spec.length, top);
          if (tail > h.z && head < h.z && rr > h.x0 && l < h.x1) head = h.z;
          let z = tail + jitter[0] * 0.005;
          let turn = jitter[1] * 0.008;
          if (worn) {
            // Damage gathers in patches instead of spreading evenly.
            const patch = Math.sin(l * 1.3 + side * 2 + 0.6) * Math.cos(tail * 1.7 + l * 0.4);
            const bad = 0.008 + Math.max(0, patch) ** 2 * 0.3;
            if (row > 0 && w1 < bad) continue;
            if (w1 < bad * 1.9) {
              z += 0.03 + w2 * 0.1;
              turn += (w3 - 0.5) * 0.3;
            } else turn += (w3 - 0.5) * 0.03;
            const damp = (tail / end) * 0.35 + Math.max(0, -patch) * 0.75;
            tone.lerp(MOSSY, Math.min(0.5, damp * 0.5 * w1 + damp * 0.15));
            if (w4 < damp * 0.9)
              moss.push({ side, x: l + (rr - l) * w2, z: tail + 0.004, y: n + spec.lift, s: 0.5 + w3 * damp });
          }
          inst.push(
            place(
              side, (l + rr) / 2, n + spec.lift + jitter[2] * 0.003, z,
              (rr - l) / spec.width, 1 + jitter[3] * 0.35, (tail - head) / spec.length,
              tilt + jitter[4] * 0.006, turn, 0,
            ),
            tone,
          );
        }
      }
    }
  }
  group.add(inst.build(spec.geometry, mats.cover[kind], rng(3)));
  if (worn) group.add(mossMesh(moss, mats.moss));
  return group;
}

function mossMesh(spots: { side: number; x: number; z: number; y: number; s: number }[], mat: THREE.Material) {
  const r = rng(55);
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + 0.22 * Math.sin(v.x * 7 + v.z * 3) * Math.cos(v.z * 8 - v.y * 4);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  const inst = new Instances();
  for (const m of spots) {
    const tufts = 3 + Math.floor(r() * 7);
    for (let i = 0; i < tufts; i++) {
      const s = (0.011 + r() * r() * 0.04) * (0.6 + m.s * 0.6);
      const c = new THREE.Color().setHSL(0.17 + r() * 0.06, 0.24 + r() * 0.12, 0.15 + r() * 0.1, THREE.SRGBColorSpace);
      inst.push(place(m.side, m.x + (r() - 0.5) * 0.2, m.y + 0.002, m.z + (r() - 0.7) * 0.045, s * (1 + r() * 0.5), s * 0.5, s, 0, r() * 3), c);
    }
  }
  return inst.build(g, mat);
}

/** Long zinc trays with a raised standing seam between each. */
function zinc(mat: THREE.Material) {
  const n = N.cover;
  const top = slopeTop(n) + 0.004;
  const end = slopeAt(n, EAVE_Z + 0.055);
  const len = end - top;
  const bays = 18;
  const w = (VERGE_X * 2) / bays;
  const r = rng(23);
  const white = (g: THREE.BufferGeometry) =>
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  const tray = boxUV(box(-w / 2, w / 2, 0, 0.012, 0, len, 0.003), 1.3);
  const seam = boxUV(box(-0.0075, 0.0075, 0, 0.042, 0, len, 0.003), 1.3);
  white(tray);
  white(seam);
  const trays = new Instances();
  const seams = new Instances();
  for (const side of [0, 1]) {
    const h = hole(side, n);
    const tone = () => new THREE.Color().setScalar(0.97 + r() * 0.06);
    for (let i = 0; i < bays; i++) {
      const a = -VERGE_X + i * w;
      for (const [l, rr] of runs(a, a + w, top, h))
        trays.push(place(side, (l + rr) / 2, n, top, (rr - l) / w, 1, 1), tone());
      const l = Math.max(a, h.x0);
      const rr = Math.min(a + w, h.x1);
      if (rr > l) trays.push(place(side, (l + rr) / 2, n, h.z, (rr - l) / w, 1, (end - h.z) / len), tone());
    }
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(VERGE_X - 0.008, Math.max(-VERGE_X + 0.008, -VERGE_X + i * w));
      const cut = x > h.x0 - 0.01 && x < h.x1 + 0.01;
      seams.push(place(side, x, n + 0.01, cut ? h.z : top, 1, 1, cut ? (end - h.z) / len : 1), new THREE.Color(1, 1, 1));
    }
  }
  return [trays.build(tray, mat, rng(5)), seams.build(seam, mat, rng(6))];
}

/* ------------------------------------------------------------------ 5 */
/** Ridge covering for one finish. The chimney and lead are shared by all three. */
export function buildRidge(kind: RoofMaterial, mat: THREE.Material, lead: THREE.Material) {
  const group = new THREE.Group();
  const t = 0.016;
  const seat = { slate: 0.236, clay: 0.29, zinc: 0.24 }[kind];
  const leg = { slate: 0.2, clay: 0.13, zinc: 0.22 }[kind];
  const round = { slate: 0.05, clay: 0.11, zinc: 0.012 }[kind];
  const piece = { slate: 0.45, clay: 0.4, zinc: 2 }[kind];

  // Follow the pitch up one side, round the apex, and down the other.
  const outline: [number, number][] = [];
  const ay = APEX + seat / COS;
  const centreY = ay - round / COS;
  const line = (offset: number) => {
    const pts: [number, number][] = [];
    const seg = 10;
    const R = round + offset;
    const footZ = leg * COS + round * SIN;
    const foot = (s: number): [number, number] => [
      s * (footZ + offset * SIN),
      centreY - (footZ - round * SIN) * TAN + round * COS + offset * COS,
    ];
    pts.push(foot(-1));
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI / 2 + PITCH - (i / seg) * PITCH * 2;
      pts.push([Math.cos(a) * R, centreY + Math.sin(a) * R]);
    }
    pts.push(foot(1));
    return pts;
  };
  outline.push(...line(t), ...line(0).reverse());

  const gap = kind === "zinc" ? 0.002 : 0.007;
  const inst = new Instances();
  const segs: [number, number][] = [
    [-VERGE_X, CHIMNEY.x - CHIMNEY.w / 2 - 0.008],
    [CHIMNEY.x + CHIMNEY.w / 2 + 0.008, VERGE_X],
  ];
  for (const [a, b] of segs) {
    const count = Math.max(1, Math.round((b - a) / piece));
    const w = (b - a) / count;
    for (let i = 0; i < count; i++)
      inst.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(a + w * (i + 0.5), 0, 0),
          new THREE.Quaternion(),
          new THREE.Vector3((w - gap) / piece, 1, 1),
        ),
      );
  }
  group.add(inst.build(boxUV(extrudeX(outline, -piece / 2, piece / 2, 0.004), 0.7), mat));
  group.add(apron(kind, lead));
  return group;
}

/** Lead laid flat on the roof around the chimney, at the height each finish needs. */
function apron(kind: RoofMaterial, lead: THREE.Material) {
  const bin = new PartBin<"lead">();
  const n = { slate: 0.238, clay: 0.29, zinc: 0.236 }[kind];
  const { x, w, d } = CHIMNEY;
  const lz = slopeAt(n, d / 2);
  for (const side of [0, 1]) {
    const cx = side === 0 ? x : -x;
    bin.add("lead", box(cx - w / 2 - 0.15, cx + w / 2 + 0.15, n, n + 0.007, lz - 0.01, lz + 0.17, 0.003), slope[side]);
    for (const s of [-1, 1]) {
      const a = cx + s * (w / 2);
      const b = cx + s * (w / 2 + 0.13);
      bin.add("lead", box(Math.min(a, b), Math.max(a, b), n, n + 0.006, slopeTop(n), lz, 0.002), slope[side]);
    }
  }
  return bin.build({ lead });
}

/** Chimney stack above the roof line, pots, and stepped lead flashing. */
export function buildStack(mats: HouseMaterials["stack"]) {
  const bin = new PartBin<keyof HouseMaterials["stack"]>();
  const { x, w, d, top } = CHIMNEY;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z = d / 2;
  const cut = N.membrane + 0.02;
  bin.add("brick", extrudeX([[-z, roofY(z, cut)], [0, roofY(0, cut)], [z, roofY(z, cut)], [z, top], [-z, top]], x0, x1));
  // Corbelled courses
  bin.add("brick", box(x0 - 0.035, x1 + 0.035, top - 0.225, top - 0.15, -z - 0.035, z + 0.035));
  bin.add("brick", box(x0 - 0.07, x1 + 0.07, top - 0.15, top, -z - 0.07, z + 0.07));
  bin.add("stone", box(x0 - 0.1, x1 + 0.1, top, top + 0.055, -z - 0.1, z + 0.1, 0.012));
  for (const px of [x - 0.24, x + 0.24]) {
    bin.add("stone", new THREE.CylinderGeometry(0.15, 0.21, 0.07, 24).translate(px, top + 0.088, 0));
    const profile = [
      [0.125, 0], [0.132, 0.04], [0.112, 0.07], [0.1, 0.34], [0.125, 0.365], [0.13, 0.4], [0.118, 0.425], [0.095, 0.425], [0.088, 0.3], [0.088, 0.02],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    bin.add("pot", new THREE.LatheGeometry(profile, 32).translate(px, top + 0.1, 0));
  }

  // Lead upstands: straight at the front and back, stepped up each side.
  const n = N.ridge + 0.006;
  for (const side of [0, 1]) {
    const f = side === 0 ? 1 : -1;
    const y = roofY(z, n);
    bin.add("lead", box(x0 - 0.006, x1 + 0.006, y - 0.04, y + 0.19, Math.min(f * z, f * (z + 0.008)), Math.max(f * z, f * (z + 0.008)), 0.002));
  }
  // Steps follow the brick courses.
  const course = 0.15;
  const steps: [number, number][] = [];
  const apexTop = Math.ceil((roofY(0, n) + 0.1) / 0.075) * 0.075;
  const right: [number, number][] = [];
  let yy = apexTop;
  let zz = 0.09;
  while (zz < z) {
    right.push([zz, yy], [zz, yy - course]);
    yy -= course;
    zz += course / TAN;
  }
  right.push([z + 0.006, yy], [z + 0.006, roofY(z + 0.006, n - 0.02)]);
  steps.push(...right, [0, roofY(0, n - 0.02)], ...right.map(([a, b]) => [-a, b] as [number, number]).reverse());
  bin.add("lead", extrudeX(steps, x1, x1 + 0.008));
  bin.add("lead", extrudeX(steps, x0 - 0.008, x0));
  return bin.build(mats, { brick: 2.7, stone: 1.2, pot: 0.7 });
}
