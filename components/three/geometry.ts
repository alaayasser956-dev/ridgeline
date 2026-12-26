import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Axis = "x" | "y" | "z";

const flat = (g: THREE.BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  return out;
};

/** Projects UVs from the dominant face direction, in metres, so brick courses line up everywhere. */
export function boxUV(source: THREE.BufferGeometry, metres = 1, grain?: Axis) {
  const g = flat(source);
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    const nx = Math.abs(n.x);
    const ny = Math.abs(n.y);
    const nz = Math.abs(n.z);
    [a, b, c].forEach((q, k) => {
      let u: number;
      let v: number;
      if (grain) {
        v = q[grain];
        u = grain === "x" ? q.y + q.z : grain === "y" ? q.x + q.z : q.x + q.y;
        v *= 0.25;
      } else if (nx >= ny && nx >= nz) [u, v] = [q.z, q.y];
      else if (ny >= nz) [u, v] = [q.x, q.z];
      else [u, v] = [q.x, q.y];
      uv[(i + k) * 2] = u / metres;
      uv[(i + k) * 2 + 1] = v / metres;
    });
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Axis-aligned box from two corners, optionally with a fine bevel. */
export function box(
  x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, bevel = 0,
) {
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  const g: THREE.BufferGeometry = bevel
    ? new RoundedBoxGeometry(w, h, d, 1, bevel)
    : new THREE.BoxGeometry(w, h, d);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

/** Extrudes a (z, y) outline along x from x0 to x1. */
export function extrudeX(points: [number, number][], x0: number, x1: number, bevel = 0) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
  });
  g.translate(0, 0, bevel);
  g.rotateY(-Math.PI / 2); // shape x becomes z, depth becomes -x
  g.translate(x1, 0, 0);
  return g;
}

/** Wall panel in the xy plane with openings, `depth` thick, outer face at z = 0. */
export function wallPanel(
  outline: [number, number][],
  holes: { x: number; y: number; w: number; h: number }[],
  depth: number,
) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of holes) {
    const p = new THREE.Path();
    p.moveTo(o.x - o.w / 2, o.y);
    p.lineTo(o.x - o.w / 2, o.y + o.h);
    p.lineTo(o.x + o.w / 2, o.y + o.h);
    p.lineTo(o.x + o.w / 2, o.y);
    p.closePath();
    shape.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth);
  return g;
}

/** Collects parts by material and merges each set into one draw call. */
export class PartBin<K extends string> {
  private parts = new Map<K, THREE.BufferGeometry[]>();

  add(key: K, g: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const f = flat(g);
    if (m) f.applyMatrix4(m);
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key)!.push(f);
  }

  build(mats: Record<K, THREE.Material>, uvMetres: Partial<Record<K, number>> = {}, grain: Partial<Record<K, Axis>> = {}) {
    const group = new THREE.Group();
    for (const [key, list] of this.parts) {
      list.forEach((g) => {
        for (const name of Object.keys(g.attributes))
          if (name !== "position" && name !== "normal") g.deleteAttribute(name);
      });
      const merged = boxUV(mergeGeometries(list)!, uvMetres[key] ?? 1, grain[key]);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, mats[key]);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

/** A list of instance transforms that becomes one InstancedMesh. */
export class Instances {
  matrices: THREE.Matrix4[] = [];
  colors: THREE.Color[] = [];

  push(m: THREE.Matrix4, c?: THREE.Color) {
    this.matrices.push(m);
    if (c) this.colors.push(c);
  }

  build(g: THREE.BufferGeometry, mat: THREE.Material, random?: () => number) {
    const count = this.matrices.length;
    const mesh = new THREE.InstancedMesh(g, mat, count);
    this.matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    this.colors.forEach((c, i) => mesh.setColorAt(i, c));
    if (random) {
      const o = new Float32Array(count * 2).map(() => random());
      g.setAttribute("aOffset", new THREE.InstancedBufferAttribute(o, 2));
    }
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}
