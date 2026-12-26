import * as THREE from "three";
import { box, extrudeX, PartBin, wallPanel } from "./geometry";
import type { HouseMaterials } from "./materials";
import { APEX, CHIMNEY, D, EAVE_Z, EAVES, N, roofY, W, WALL } from "./dims";

type Key = keyof HouseMaterials["body"];
type Opening = { x: number; y: number; w: number; h: number };

const X = W / 2;
const Z = D / 2;

/** Everything below the roof. Static: it never moves when the layers lift. */
export function buildBody(mats: HouseMaterials["body"], opts: { extension: boolean }) {
  const bin = new PartBin<Key>();

  const front: Opening[] = [-3, 3].map((x) => ({ x, y: 0.85, w: 1.08, h: 1.55 }));
  front.push(...[-3, 0, 3].map((x) => ({ x, y: 3.2, w: 1.08, h: 1.35 })));
  const door: Opening = { x: 0, y: 0.18, w: 1.06, h: 2.42 };
  const back: Opening[] = [-3, 0, 3].flatMap((x) => [
    { x, y: 0.85, w: 1.08, h: 1.55 },
    { x, y: 3.2, w: 1.08, h: 1.35 },
  ]);
  const side: Opening[] = [
    { x: 0, y: 3.2, w: 0.98, h: 1.35 },
    ...(opts.extension ? [] : [{ x: 0, y: 0.85, w: 0.98, h: 1.55 }]),
  ];

  // Wall-local space to house space, for each face of the house.
  const faces = {
    front: new THREE.Matrix4().makeTranslation(0, 0, Z),
    back: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -Z),
    right: new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X, 0, 0),
    left: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-X, 0, 0),
  };

  const long: [number, number][] = [[-X, 0], [X, 0], [X, EAVES], [-X, EAVES]];
  bin.add("brick", wallPanel(long, [...front, door], WALL), faces.front);
  bin.add("brick", wallPanel(long, back, WALL), faces.back);

  const inner = Z - WALL;
  const top = N.membrane - 0.008;
  const gable: [number, number][] = [
    [-inner, 0], [inner, 0], [inner, EAVES], [Z, EAVES], [Z, roofY(Z, top)],
    [0, roofY(0, top)], [-Z, roofY(Z, top)], [-Z, EAVES], [-inner, EAVES],
  ];
  bin.add("brick", wallPanel(gable, side, WALL), faces.right);
  bin.add("brick", wallPanel(gable, [], WALL), faces.left);

  front.forEach((o) => sashWindow(bin, o, faces.front));
  back.forEach((o) => sashWindow(bin, o, faces.back));
  side.forEach((o) => sashWindow(bin, o, faces.right));
  frontDoor(bin, door, faces.front);

  // Stone plinth, broken for the doorstep.
  const p = 0.035;
  bin.add("stone", box(-X - p, -0.78, 0, 0.2, Z - 0.05, Z + p, 0.012));
  bin.add("stone", box(0.78, X + p, 0, 0.2, Z - 0.05, Z + p, 0.012));
  bin.add("stone", box(-X - p, X + p, 0, 0.2, -Z - p, -Z + 0.05, 0.012));
  bin.add("stone", box(X - 0.05, X + p, 0, 0.2, -Z, Z, 0.012));
  bin.add("stone", box(-X - p, -X + 0.05, 0, 0.2, -Z, Z, 0.012));

  // Loft floor, and the part of the chimney breast that stays inside the house.
  bin.add("timber", box(-X + WALL, X - WALL, EAVES - 0.12, EAVES - 0.08, -inner, inner));
  const cz = CHIMNEY.d / 2;
  bin.add("brick", extrudeX(
    [[-cz, EAVES - 0.1], [cz, EAVES - 0.1], [cz, roofY(cz, -0.03)], [0, roofY(0, -0.03)], [-cz, roofY(cz, -0.03)]],
    CHIMNEY.x - CHIMNEY.w / 2, CHIMNEY.x + CHIMNEY.w / 2,
  ));

  eaves(bin);
  if (opts.extension) extension(bin);

  return bin.build(mats, { brick: 2.7, stone: 1.2, timber: 0.5, flat: 1.4 }, { timber: "x" });
}

/** Six-over-six sliding sash, set back in the brick with a stone sill and lintel. */
function sashWindow(bin: PartBin<Key>, o: Opening, m: THREE.Matrix4) {
  const L = o.x - o.w / 2;
  const R = o.x + o.w / 2;
  const B = o.y;
  const T = o.y + o.h;
  const add = (k: Key, g: THREE.BufferGeometry) => bin.add(k, g, m);

  add("stone", box(L - 0.1, R + 0.1, B - 0.085, B + 0.004, -0.13, 0.06, 0.01));
  add("stone", box(L - 0.14, R + 0.14, T - 0.004, T + 0.215, -0.06, 0.008, 0.006));

  // Box frame
  const f = 0.055;
  add("white", box(L, L + f, B, T, -0.24, -0.1, 0.004));
  add("white", box(R - f, R, B, T, -0.24, -0.1, 0.004));
  add("white", box(L + f, R - f, T - f, T, -0.24, -0.1, 0.004));
  add("white", box(L + f, R - f, B, B + 0.05, -0.24, -0.095, 0.004));

  // Upper sash sits forward of the lower one, as it does on the real thing.
  const l = L + f;
  const r = R - f;
  const mid = (B + T) / 2 + 0.01;
  const sash = (y0: number, y1: number, z: number, bottomRail: number) => {
    const s = 0.045;
    add("white", box(l, l + s, y0, y1, z - 0.04, z, 0.004));
    add("white", box(r - s, r, y0, y1, z - 0.04, z, 0.004));
    add("white", box(l + s, r - s, y1 - s, y1, z - 0.04, z, 0.004));
    add("white", box(l + s, r - s, y0, y0 + bottomRail, z - 0.04, z, 0.004));
    const gw = (r - l) / 3;
    for (const i of [1, 2]) add("white", box(l + gw * i - 0.011, l + gw * i + 0.011, y0, y1, z - 0.03, z - 0.006));
    const my = (y0 + bottomRail + y1 - s) / 2;
    add("white", box(l, r, my - 0.011, my + 0.011, z - 0.03, z - 0.006));
    add("glass", box(l + 0.01, r - 0.01, y0 + 0.01, y1 - 0.01, z - 0.026, z - 0.02));
  };
  sash(mid - 0.025, T - f, -0.135, 0.04);
  sash(B + 0.05, mid + 0.02, -0.18, 0.075);
}

function frontDoor(bin: PartBin<Key>, o: Opening, m: THREE.Matrix4) {
  const L = o.x - o.w / 2;
  const R = o.x + o.w / 2;
  const B = o.y;
  const T = o.y + o.h;
  const add = (k: Key, g: THREE.BufferGeometry) => bin.add(k, g, m);

  // Steps
  add("stone", box(-0.78, 0.78, 0, 0.09, -0.3, 0.62, 0.012));
  add("stone", box(-0.78, 0.78, 0.09, B, -0.3, 0.3, 0.012));

  // Stone surround and a flat, lead-topped canopy
  add("stone", box(L - 0.2, L + 0.004, B, T + 0.04, -0.06, 0.05, 0.01));
  add("stone", box(R - 0.004, R + 0.2, B, T + 0.04, -0.06, 0.05, 0.01));
  add("stone", box(L - 0.2, R + 0.2, T - 0.004, T + 0.2, -0.06, 0.05, 0.01));
  add("white", box(L - 0.32, R + 0.32, T + 0.2, T + 0.285, -0.02, 0.52, 0.012));
  add("white", box(L - 0.28, R + 0.28, T + 0.285, T + 0.33, -0.02, 0.48, 0.008));
  add("lead", box(L - 0.3, R + 0.3, T + 0.33, T + 0.345, -0.02, 0.5, 0.004));

  // Frame with a three-pane fanlight
  const f = 0.06;
  const bar = B + 2.0;
  add("white", box(L, L + f, B, T, -0.24, -0.1, 0.005));
  add("white", box(R - f, R, B, T, -0.24, -0.1, 0.005));
  add("white", box(L + f, R - f, T - f, T, -0.24, -0.1, 0.005));
  add("white", box(L + f, R - f, bar, bar + 0.06, -0.24, -0.1, 0.005));
  add("glass", box(L + f, R - f, bar + 0.05, T - f, -0.17, -0.16));
  const gw = (o.w - f * 2) / 3;
  for (const i of [1, 2]) add("white", box(L + f + gw * i - 0.012, L + f + gw * i + 0.012, bar + 0.05, T - f, -0.16, -0.135));

  // Six-panel door: stiles and rails stand proud, panels are raised inside them.
  const l = L + f;
  const r = R - f;
  const z = -0.145;
  add("door", box(l, r, B, bar, z - 0.05, z - 0.022));
  const stile = 0.11;
  const c = (l + r) / 2;
  const rails: [number, number][] = [[B, B + 0.2], [B + 0.78, B + 0.94], [B + 1.5, B + 1.6], [bar - 0.11, bar]];
  add("door", box(l, l + stile, B, bar, z - 0.03, z, 0.006));
  add("door", box(r - stile, r, B, bar, z - 0.03, z, 0.006));
  add("door", box(c - 0.05, c + 0.05, B, bar, z - 0.03, z, 0.006));
  rails.forEach(([y0, y1]) => add("door", box(l + 0.02, r - 0.02, y0, y1, z - 0.031, z - 0.001, 0.006)));
  for (let i = 0; i < 3; i++) {
    const y0 = rails[i][1] + 0.035;
    const y1 = rails[i + 1][0] - 0.035;
    add("door", box(l + stile + 0.035, c - 0.085, y0, y1, z - 0.03, z - 0.008, 0.008));
    add("door", box(c + 0.085, r - stile - 0.035, y0, y1, z - 0.03, z - 0.008, 0.008));
  }
  const knob = new THREE.SphereGeometry(0.032, 16, 12);
  knob.translate(r - 0.055, B + 0.98, z + 0.045);
  add("metal", knob);
  add("metal", box(c - 0.13, c + 0.13, B + 0.835, B + 0.885, z - 0.005, z + 0.008, 0.004));
  add("metal", box(l, r, B, B + 0.02, -0.16, -0.06, 0.004));
}

/** White fascias, soffits and bargeboards, with dark half-round gutters. */
function eaves(bin: PartBin<Key>) {
  const foot = 4.9;
  for (const s of [1, -1]) {
    const m = s === 1 ? undefined : new THREE.Matrix4().makeRotationY(Math.PI);
    const add = (k: Key, g: THREE.BufferGeometry) => bin.add(k, g, m);
    add("white", box(-X, X, foot, 5.125, EAVE_Z, EAVE_Z + 0.025, 0.004));
    add("white", box(-X, X, foot, foot + 0.018, Z - 0.02, EAVE_Z + 0.005));

    const gz = EAVE_Z + 0.093;
    const gy = 5.095;
    const ring: [number, number][] = [];
    const seg = 14;
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI + (i / seg) * Math.PI;
      ring.push([gz + Math.cos(a) * 0.066, gy + Math.sin(a) * 0.066]);
    }
    for (let i = seg; i >= 0; i--) {
      const a = Math.PI + (i / seg) * Math.PI;
      ring.push([gz + Math.cos(a) * 0.056, gy + Math.sin(a) * 0.056]);
    }
    const end = X + 0.09;
    add("dark", extrudeX(ring, -end, end));
    const cap = ring.slice(0, seg + 1);
    add("dark", extrudeX(cap, end - 0.004, end + 0.006));
    add("dark", extrudeX(cap, -end - 0.006, -end + 0.004));
    for (let x = -4; x <= 4; x += 1) {
      const hoop: [number, number][] = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        hoop.push([gz + Math.cos(a) * 0.073, gy + Math.sin(a) * 0.073]);
      }
      for (let i = 10; i >= 0; i--) {
        const a = Math.PI + (i / 10) * Math.PI;
        hoop.push([gz + Math.cos(a) * 0.064, gy + Math.sin(a) * 0.064]);
      }
      add("dark", extrudeX(hoop, x - 0.014, x + 0.014));
    }

    // Downpipe with a swan neck
    const px = X - 0.24;
    const wall = Z + 0.075;
    const pts = [
      [gz, gy - 0.05], [gz, 4.84], [gz - 0.03, 4.78], [wall + 0.03, 4.55], [wall, 4.48], [wall, 0.14], [wall + 0.09, 0.07],
    ].map(([z, y]) => new THREE.Vector3(px, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.02);
    add("dark", new THREE.TubeGeometry(curve, 90, 0.036, 14));
    for (const y of [0.55, 2.4, 4.2]) add("dark", box(px - 0.06, px + 0.06, y - 0.02, y + 0.02, Z, wall + 0.045, 0.006));
    add("dark", box(px - 0.05, px + 0.05, gy - 0.11, gy - 0.045, gz - 0.05, gz + 0.05, 0.01));
  }

  const t = N.membrane - 0.006;
  const b = -0.09;
  const ez = EAVE_Z + 0.024;
  const board: [number, number][] = [
    [ez, foot], [ez, roofY(ez, t)], [0, roofY(0, t)], [-ez, roofY(ez, t)], [-ez, foot],
    [-Z, foot], [-Z, roofY(Z, b)], [0, APEX + b * 1.305], [Z, roofY(Z, b)], [Z, foot],
  ];
  bin.add("white", extrudeX(board, X, X + 0.036, 0.004));
  bin.add("white", extrudeX(board, -X - 0.036, -X, 0.004));
}

/** Small single-storey side extension with a flat, single-ply roof. */
function extension(bin: PartBin<Key>) {
  const x1 = X + 3.1;
  const z0 = -2.4;
  const z1 = 2.1;
  const h = 2.72;
  const doors = { x: 0.35, y: 0.06, w: 2.1, h: 2.15 };
  const m = new THREE.Matrix4().makeTranslation((X + x1) / 2, 0, z1);
  const hw = (x1 - X) / 2;
  bin.add("brick", wallPanel([[-hw, 0], [hw, 0], [hw, h], [-hw, h]], [doors], WALL), m);
  bin.add("brick", box(X, x1, 0, h, z0, z0 + WALL));
  const win = { x: 0.2, y: 0.95, w: 1.3, h: 1.2 };
  const right = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x1, 0, 0);
  bin.add("brick", wallPanel([[-z1 + WALL, 0], [-z0 - WALL, 0], [-z0 - WALL, h], [-z1 + WALL, h]], [win], WALL), right);

  const add = (k: Key, g: THREE.BufferGeometry, mm = m) => bin.add(k, g, mm);
  const l = doors.x - doors.w / 2;
  const w = doors.w / 3;
  add("glass", box(l, l + doors.w, 0.06, 2.21, -0.17, -0.16));
  for (let i = 0; i < 3; i++) {
    const a = l + w * i;
    add("dark", box(a, a + 0.05, 0.06, 2.21, -0.19, -0.11, 0.004));
    add("dark", box(a + w - 0.05, a + w, 0.06, 2.21, -0.19, -0.11, 0.004));
    add("dark", box(a, a + w, 2.15, 2.21, -0.19, -0.11, 0.004));
    add("dark", box(a, a + w, 0.06, 0.13, -0.19, -0.11, 0.004));
  }
  add("glass", box(win.x - 0.65, win.x + 0.65, 0.95, 2.15, -0.17, -0.16), right);
  for (const [a, b, c, d] of [[-0.65, -0.6, 0.95, 2.15], [0.6, 0.65, 0.95, 2.15], [-0.65, 0.65, 0.95, 1.0], [-0.65, 0.65, 2.1, 2.15]])
    add("dark", box(win.x + a, win.x + b, c, d, -0.19, -0.11, 0.004), right);
  add("stone", box(win.x - 0.75, win.x + 0.75, 0.87, 0.952, -0.13, 0.06, 0.008), right);
  bin.add("stone", box(X, x1 + 0.035, 0, 0.1, z1 - 0.02, z1 + 0.035, 0.01));
  bin.add("stone", box(x1 - 0.02, x1 + 0.035, 0, 0.1, z0, z1, 0.01));

  // Deck, white fascia, dark edge trim, welted sheet joints
  const o = 0.12;
  const X1 = x1 + o;
  const Z0 = z0 - o;
  const Z1 = z1 + o;
  bin.add("white", box(X, X1, h, h + 0.2, Z0, Z1, 0.006));
  bin.add("dark", box(X, X1 + 0.025, h + 0.17, h + 0.255, Z1 - 0.05, Z1 + 0.025, 0.008));
  bin.add("dark", box(X, X1 + 0.025, h + 0.17, h + 0.255, Z0 - 0.025, Z0 + 0.05, 0.008));
  bin.add("dark", box(X1 - 0.05, X1 + 0.025, h + 0.17, h + 0.255, Z0, Z1, 0.008));
  bin.add("flat", box(X, X1 - 0.04, h + 0.18, h + 0.225, Z0 + 0.04, Z1 - 0.04));
  for (const z of [-1.05, 0.55]) bin.add("flat", box(X, X1 - 0.05, h + 0.225, h + 0.231, z - 0.05, z + 0.05, 0.002));
  bin.add("lead", box(X, X + 0.012, h + 0.22, h + 0.38, Z0 + 0.05, Z1 - 0.05, 0.003));
  bin.add("lead", box(X, X + 0.12, h + 0.225, h + 0.236, Z0 + 0.05, Z1 - 0.05, 0.003));

  // Rooflight
  const [a, b, c, d] = [X + 0.95, X + 2.35, -1.35, 0.85];
  const y = h + 0.225;
  bin.add("dark", box(a, b, y, y + 0.15, c, d, 0.012));
  bin.add("glass", box(a + 0.05, b - 0.05, y + 0.15, y + 0.172, c + 0.05, d - 0.05, 0.004));
  bin.add("dark", box(a + 0.05, b - 0.05, y + 0.15, y + 0.177, -0.27, -0.23, 0.003));
}

