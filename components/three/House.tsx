"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import type { RoofMaterial } from "@/content/site";
import { buildHouse, type Condition } from "./buildHouse";
import { CameraRig } from "./CameraRig";
import { createSceneState, touch, views, type CameraPreset, type SceneState } from "./scene";
import { StudioLights } from "./StudioLights";

export type HouseProps = {
  /** 0 = closed, 1 = five floating layers. */
  explode?: number;
  material?: RoofMaterial;
  condition?: Condition;
  camera?: CameraPreset;
  theme?: "light" | "dark";
  /** Live state. When given it takes over from `explode`, `camera` and `theme`. */
  state?: SceneState;
  /** Finishes to keep ready, so `material` can change with a smooth sweep. */
  finishes?: RoofMaterial[];
  low?: boolean;
  brick?: string;
  extension?: boolean;
  reducedMotion?: boolean;
};

/** The whole model with its lights and camera. Place it inside any R3F canvas. */
export function House({
  explode = 0,
  material = "slate",
  condition = "new",
  camera = "hero",
  theme = "light",
  state: external,
  finishes,
  low = false,
  brick = "#ffffff",
  extension = false,
  reducedMotion = false,
}: HouseProps) {
  const gl = useThree((s) => s.gl);
  const own = useMemo(() => createSceneState(views[camera]), []); // eslint-disable-line react-hooks/exhaustive-deps
  const state = external ?? own;

  useEffect(() => {
    if (external) return;
    Object.assign(own.view, views[camera]);
    own.explode = explode;
    own.dark = theme === "dark" ? 1 : 0;
    touch(own, 2);
  }, [external, own, camera, explode, theme]);

  const list = (finishes ?? [material]).join();
  const house = useMemo(
    () => buildHouse({ finishes: list.split(",") as RoofMaterial[], condition, low, brick, extension }),
    [list, condition, low, brick, extension],
  );
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    return () => house.dispose();
  }, [house, gl]);

  // Sweep the new finish along the ridge.
  const shown = useRef(material);
  useEffect(() => {
    const from = shown.current;
    if (!list.includes(",")) return;
    if (from === material) {
      house.setFinish(material, material, 1);
      return;
    }
    shown.current = material;
    const p = { t: 0 };
    const tween = gsap.to(p, {
      t: 1,
      duration: reducedMotion ? 0.01 : 1.3,
      ease: "power2.inOut",
      onUpdate: () => {
        house.setFinish(from, material, p.t);
        gl.shadowMap.needsUpdate = true;
        touch(state, 2);
      },
    });
    return () => {
      tween.kill();
      house.setFinish(material, material, 1);
      gl.shadowMap.needsUpdate = true;
      touch(state, 2);
    };
  }, [material, house, list, gl, state, reducedMotion]);

  const last = useRef(-1);
  useFrame(() => {
    if (last.current !== state.explode) {
      last.current = state.explode;
      house.setExplode(state.explode);
      gl.shadowMap.needsUpdate = true;
    }
    for (let i = 0; i < 6; i++) house.dims[i].value = state.dims[i];
  }, -1);

  return (
    <>
      <CameraRig state={state} />
      <StudioLights state={state} low={low} extension={extension} />
      <primitive object={house.root} dispose={null} />
    </>
  );
}
