import * as THREE from "three";
import type { RoofMaterial } from "@/content/site";
import { acquireTextures, releaseTextures, type TextureName } from "./textures";

export type Dim = { value: number };

/**
 * All materials for one house. Each takes a shared `dim` uniform so the build
 * sequence can fade a whole layer towards black without touching React, and
 * instanced tiles read a per-instance UV offset so no two share a face.
 */
export function createMaterials(opts: {
  dims: Dim[]; // [body, rafters, membrane, battens, cover, ridge]
  low: boolean;
  worn: boolean;
  brick: THREE.ColorRepresentation;
  clip: Record<RoofMaterial, THREE.Plane[]>;
}) {
  const { dims, low, worn, clip } = opts;
  const used: TextureName[] = [];
  const all: THREE.Material[] = [];

  const make = (
    p: THREE.MeshStandardMaterialParameters & { tex?: TextureName; bump?: number },
    dim: Dim,
    offset = false,
  ) => {
    const { tex, bump = 1, ...params } = p;
    const m = new THREE.MeshStandardMaterial(params);
    if (tex) {
      used.push(tex);
      const set = acquireTextures(tex, low);
      m.map = set.map;
      m.normalMap = set.normalMap;
      m.roughnessMap = set.roughnessMap;
      m.normalScale.setScalar(bump);
    }
    m.onBeforeCompile = (s) => {
      s.uniforms.uDim = dim;
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uDim;")
        .replace("#include <opaque_fragment>", "outgoingLight *= uDim;\n#include <opaque_fragment>");
      if (offset) {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec2 aOffset;")
          .replace(
            "#include <uv_vertex>",
            "#include <uv_vertex>\nvMapUv += aOffset; vNormalMapUv += aOffset; vRoughnessMapUv += aOffset;",
          );
      }
    };
    m.customProgramCacheKey = () => (offset ? "dim-offset" : "dim");
    all.push(m);
    return m;
  };

  const [body, rafters, membrane, battens, cover, ridge] = dims;
  const lead = { tex: "zinc" as const, color: worn ? "#8a8d8d" : "#747b82", metalness: 0.3, bump: 0.6 };

  const mats = {
    body: {
      brick: make({ tex: "brick", color: opts.brick, bump: 0.9 }, body),
      white: make({ color: worn ? "#dddad2" : "#f3f2ef", roughness: 0.5 }, body),
      dark: make({ color: "#25282b", roughness: 0.42, metalness: 0.15 }, body),
      stone: make({ tex: "stone", color: "#dcd6ca", bump: 0.5 }, body),
      glass: make({ color: "#36444f", roughness: 0.08, metalness: 0.35, envMapIntensity: 1.6 }, body),
      door: make({ color: "#1f2d38", roughness: 0.38 }, body),
      metal: make({ color: "#b9b4a8", roughness: 0.28, metalness: 0.9 }, body),
      timber: make({ tex: "timber", color: "#c4beb4" }, body),
      lead: make(lead, body),
      flat: make({ tex: "stone", color: "#6d7276", bump: 0.35 }, body),
    },
    rafters: make({ tex: "timber", color: "#ffffff" }, rafters),
    membrane: make(
      {
        color: worn ? "#33363a" : "#7d858d",
        roughness: 0.6,
        transparent: true,
        opacity: worn ? 0.97 : 0.74,
        side: THREE.DoubleSide,
      },
      membrane,
    ),
    battens: make({ tex: "timber", color: worn ? "#8f7f6c" : "#f3e6d0" }, battens),
    cover: {
      slate: make(
        { tex: "slate", vertexColors: true, clippingPlanes: clip.slate, clipShadows: true },
        cover,
        true,
      ),
      clay: make(
        {
          tex: "clay",
          vertexColors: true,
          side: THREE.DoubleSide,
          clippingPlanes: clip.clay,
          clipShadows: true,
        },
        cover,
        true,
      ),
      zinc: make(
        {
          tex: "zinc",
          color: "#8b9398",
          metalness: 0.55,
          vertexColors: true,
          clippingPlanes: clip.zinc,
          clipShadows: true,
        },
        cover,
        true,
      ),
    },
    moss: make({ color: "#ffffff", roughness: 1 }, cover),
    ridge: {
      slate: make({ tex: "stone", color: worn ? "#62635e" : "#5a626b", clippingPlanes: clip.slate, clipShadows: true }, ridge),
      clay: make({ tex: "clay", color: worn ? "#7f6353" : "#ad735a", clippingPlanes: clip.clay, clipShadows: true }, ridge),
      zinc: make({ tex: "zinc", color: "#8b9398", metalness: 0.55, clippingPlanes: clip.zinc, clipShadows: true }, ridge),
    },
    flash: {
      slate: make({ ...lead, clippingPlanes: clip.slate, clipShadows: true }, ridge),
      clay: make({ ...lead, clippingPlanes: clip.clay, clipShadows: true }, ridge),
      zinc: make({ ...lead, clippingPlanes: clip.zinc, clipShadows: true }, ridge),
    },
    stack: {
      brick: make({ tex: "brick", color: opts.brick, bump: 0.9 }, ridge),
      stone: make({ tex: "stone", color: "#cfc9bd", bump: 0.6 }, ridge),
      lead: make(lead, ridge),
      pot: make({ tex: "clay", color: worn ? "#9c7a66" : "#b98468", side: THREE.DoubleSide }, ridge),
    },
  };

  return {
    ...mats,
    dispose() {
      all.forEach((m) => m.dispose());
      used.forEach((t) => releaseTextures(t, low));
    },
  };
}

export type HouseMaterials = ReturnType<typeof createMaterials>;
