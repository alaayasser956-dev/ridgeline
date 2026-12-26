import * as THREE from "three";
import type { RoofMaterial } from "@/content/site";
import { buildBody } from "./body";
import { LIFT, VERGE_X } from "./dims";
import { createMaterials, type Dim } from "./materials";
import { buildBattens, buildCover, buildMembrane, buildRafters, buildRidge, buildStack, GAUGE } from "./roof";

export type Condition = "new" | "worn";
export type HouseOptions = {
  finishes: RoofMaterial[];
  condition: Condition;
  low: boolean;
  brick: string;
  extension: boolean;
};

const FAR = 100;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function buildHouse(opts: HouseOptions) {
  const worn = opts.condition === "worn";
  const dims: Dim[] = Array.from({ length: 6 }, () => ({ value: 1 }));

  // One clipping plane per finish. Sweeping them along the ridge swaps the roof.
  const planes: Record<RoofMaterial, THREE.Plane> = {
    slate: new THREE.Plane(new THREE.Vector3(-1, 0, 0), FAR),
    clay: new THREE.Plane(new THREE.Vector3(-1, 0, 0), FAR),
    zinc: new THREE.Plane(new THREE.Vector3(-1, 0, 0), FAR),
  };
  const swap = opts.finishes.length > 1;
  const clip = {
    slate: swap ? [planes.slate] : [],
    clay: swap ? [planes.clay] : [],
    zinc: swap ? [planes.zinc] : [],
  };

  const mats = createMaterials({ dims, low: opts.low, worn, brick: opts.brick, clip });
  const root = new THREE.Group();
  root.add(buildBody(mats.body, opts));

  const layers = Array.from({ length: 5 }, () => new THREE.Group());
  layers[0].add(buildRafters(mats.rafters));
  layers[1].add(buildMembrane(mats.membrane));
  layers[2].add(buildBattens(mats.battens, opts.low ? GAUGE.low : GAUGE.full));
  layers[4].add(buildStack(mats.stack));
  root.add(...layers);

  const covers = {} as Record<RoofMaterial, THREE.Group[]>;
  for (const f of opts.finishes) {
    const cover = buildCover(f, mats, { low: opts.low, worn });
    const ridge = buildRidge(f, mats.ridge[f], mats.flash[f]);
    layers[3].add(cover);
    layers[4].add(ridge);
    covers[f] = [cover, ridge];
  }

  /** Lifts the layers. The top one leaves first and lands last, so nothing ever crosses. */
  const setExplode = (e: number) => {
    const lag = 0.11;
    const span = 1 - lag * 4;
    layers.forEach((layer, i) => {
      const t = Math.min(1, Math.max(0, (e - (4 - i) * lag) / span));
      layer.position.y = ease(t) * LIFT * (i + 1);
    });
  };

  /** Shows `to`, revealed over `from` as t goes from 0 to 1 along the ridge. */
  const setFinish = (from: RoofMaterial, to: RoofMaterial, t: number) => {
    const edge = -VERGE_X - 0.05 + t * (VERGE_X * 2 + 0.1);
    for (const f of opts.finishes) {
      const on = (f === to && t > 0) || (f === from && t < 1);
      covers[f].forEach((g) => (g.visible = on));
      if (from === to || t <= 0 || t >= 1) planes[f].set(planes[f].normal.set(-1, 0, 0), FAR);
      else if (f === to) planes[f].set(planes[f].normal.set(-1, 0, 0), edge);
      else if (f === from) planes[f].set(planes[f].normal.set(1, 0, 0), -edge);
    }
  };
  setFinish(opts.finishes[0], opts.finishes[0], 1);

  return {
    root,
    dims,
    setExplode,
    setFinish,
    dispose() {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      mats.dispose();
    },
  };
}

export type HouseModel = ReturnType<typeof buildHouse>;
