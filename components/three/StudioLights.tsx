"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { D, W } from "./dims";
import type { SceneState } from "./scene";
import { contactShadowTexture } from "./textures";

const PLANE = 24;
const mix = THREE.MathUtils.lerp;

/** Softbox studio. The environment is drawn from light panels, not an HDRI file. */
export function StudioLights({ state, low, extension }: { state: SceneState; low: boolean; extension: boolean }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const rimLeft = useRef<THREE.DirectionalLight>(null);
  const contact = useRef<THREE.MeshBasicMaterial>(null);
  const tex = useMemo(() => {
    const rects = [[-W / 2, W / 2, -D / 2, D / 2]];
    if (extension) rects.push([W / 2, W / 2 + 3.1, -2.4, 2.1]);
    return contactShadowTexture(rects, PLANE);
  }, [extension]);
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame(() => {
    const d = state.dark;
    scene.environmentIntensity = mix(0.74, 0.34, d);
    if (key.current) {
      key.current.intensity = mix(2.9, 2.5, d);
      key.current.shadow.intensity = mix(0.86, 0.72, state.explode);
    }
    if (rim.current) rim.current.intensity = mix(0.5, 3.4, d);
    if (rimLeft.current) rimLeft.current.intensity = mix(0, 1.5, d);
    if (contact.current) contact.current.opacity = 1 - d;
  }, -1);

  return (
    <>
      <directionalLight
        ref={key}
        position={[-9, 17, 15]}
        color="#fff6ea"
        castShadow
        shadow-mapSize={low ? 1024 : 2048}
        shadow-radius={low ? 2 : 3}
        shadow-bias={-0.0002}
        shadow-normalBias={0.018}
      >
        <orthographicCamera attach="shadow-camera" args={[-11, 11, 13, -9, 4, 44]} />
      </directionalLight>
      <directionalLight ref={rim} position={[14, 10, -12]} color="#eef3ff" />
      <directionalLight ref={rimLeft} position={[-14, 7, -9]} color="#eef3ff" />

      <Environment resolution={low ? 128 : 256} frames={1}>
        <color attach="background" args={["#8d9095"]} />
        <Lightformer form="rect" intensity={5} position={[-6, 9, 8]} scale={[10, 7, 1]} color="#fff8ee" />
        <Lightformer form="rect" intensity={2.6} position={[10, 5, 5]} scale={[4, 10, 1]} color="#f3f6ff" />
        <Lightformer form="rect" intensity={2.4} position={[0, 12, -3]} scale={[16, 6, 1]} />
        <Lightformer form="rect" intensity={1.8} position={[-10, 3, -6]} scale={[5, 8, 1]} />
        <Lightformer form="rect" intensity={0.5} position={[0, -6, 0]} scale={[20, 20, 1]} color="#ddd8d0" />
      </Environment>

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.004, 0]} renderOrder={-2}>
        <planeGeometry args={[PLANE, PLANE]} />
        <meshBasicMaterial ref={contact} map={tex} transparent depthWrite={false} toneMapped={false} color="#000" />
      </mesh>
    </>
  );
}
