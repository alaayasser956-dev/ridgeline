"use client";

import { Canvas, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { Component, useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { House, type HouseProps } from "./House";
import { FOV, touch, type SceneState } from "./scene";

/**
 * Draws from the GSAP ticker, after Lenis and ScrollTrigger have run, so scroll
 * and 3D always land in the same frame. When nothing has changed it draws nothing.
 */
function Ticker({ state, active, onReady }: { state: SceneState; active: boolean; onReady?: () => void }) {
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const ready = useRef(onReady);
  ready.current = onReady;
  const drawn = useRef(0);

  useEffect(() => touch(state, 2), [size, state, active]);

  useEffect(() => {
    // Shadows only change when the roof does; House asks for each update.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl]);

  useEffect(() => {
    if (!active) return;
    const tick = (time: number) => {
      if (state.frames <= 0) return;
      state.frames--;
      advance(time);
      if (++drawn.current === 3) ready.current?.();
    };
    touch(state, 4);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [active, advance, state]);

  return null;
}

/** Keeps a WebGL failure inside the canvas. The still image behind it stays visible. */
class Boundary extends Component<{ children: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export type HouseCanvasProps = Omit<HouseProps, "state"> & {
  state: SceneState;
  active: boolean;
  onReady?: () => void;
  onFail?: () => void;
};

export default function HouseCanvas({ state, active, onReady, onFail, ...house }: HouseCanvasProps) {
  return (
    <Boundary onFail={onFail}>
      <Canvas
        frameloop="never"
        dpr={[1, house.low ? 1.5 : 2]}
        shadows={{ type: THREE.PCFShadowMap }}
        camera={{ fov: FOV }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
        }}
        resize={{ debounce: 0, scroll: false }}
        style={{ pointerEvents: "none" }}
        aria-hidden="true"
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          gl.domElement.addEventListener("webglcontextlost", () => onFail?.());
        }}
      >
        <House state={state} {...house} />
        <Ticker state={state} active={active} onReady={onReady} />
      </Canvas>
    </Boundary>
  );
}
