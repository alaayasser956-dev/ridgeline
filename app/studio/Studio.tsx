"use client";

import { useEffect, useState } from "react";
import HouseCanvas from "@/components/three/HouseCanvas";
import { createSceneState, views, type CameraPreset, type SceneState } from "@/components/three/scene";
import type { RoofMaterial } from "@/content/site";

type Shot = {
  state: SceneState;
  material: RoofMaterial;
  condition: "new" | "worn";
  brick: string;
  extension: boolean;
  bg: string;
  low: boolean;
};

/** Reads one shot from the query string, e.g. ?view=roof&az=20&mh=3&material=clay */
export function Studio() {
  const [shot, setShot] = useState<Shot>();

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const view = { ...views[(q.get("view") ?? "hero") as CameraPreset] };
    for (const k of Object.keys(view) as (keyof typeof view)[]) if (q.has(k)) view[k] = Number(q.get(k));
    const dims = q.get("dims")?.split(",").map(Number);
    setShot({
      state: createSceneState(view, {
        explode: Number(q.get("explode") ?? 0),
        dark: Number(q.get("dark") ?? 0),
        ...(dims ? { dims } : {}),
      }),
      material: (q.get("material") ?? "slate") as RoofMaterial,
      condition: (q.get("condition") ?? "new") as "new" | "worn",
      brick: q.get("brick") ?? "#ffffff",
      extension: q.has("extension"),
      low: q.has("low"),
      bg: q.get("bg") ?? "transparent",
    });
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
  }, []);

  if (!shot) return null;
  const { state, bg, ...house } = shot;
  return (
    <div style={{ position: "fixed", inset: 0, background: bg }}>
      <HouseCanvas state={state} active {...house} onReady={() => (document.body.dataset.ready = "1")} />
    </div>
  );
}
