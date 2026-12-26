"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FOV, type SceneState } from "./scene";

const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** Turns the current view into a camera pose. Runs before every draw. */
export function CameraRig({ state }: { state: SceneState }) {
  useFrame(({ camera, size }) => {
    const v = state.view;
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const dist = Math.max(v.mh, v.mw / aspect) / 2 / HALF;
    const az = THREE.MathUtils.degToRad(v.az);
    const el = THREE.MathUtils.degToRad(v.el);
    cam.position.set(
      v.tx + dist * Math.sin(az) * Math.cos(el),
      v.ty + dist * Math.sin(el),
      v.tz + dist * Math.cos(az) * Math.cos(el),
    );
    cam.lookAt(v.tx, v.ty, v.tz);
    cam.fov = FOV;
    cam.aspect = aspect;
    cam.near = Math.max(1, dist - 24);
    cam.far = dist + 40;
    cam.setViewOffset(size.width, size.height, -v.sx * size.width, -v.sy * size.height, size.width, size.height);
  }, -1);
  return null;
}
