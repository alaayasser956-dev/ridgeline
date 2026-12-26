

/**
 * A camera view. The camera never uses raw distance: `mh` and `mw` are the
 * metres that must stay visible, so every screen shape frames the house alike.
 * `sx` and `sy` slide the finished picture across the screen (as a fraction of
 * it) without changing perspective.
 */
export type View = {
  az: number; // degrees round from the front
  el: number; // degrees above the horizon
  mh: number;
  mw: number;
  tx: number;
  ty: number;
  tz: number;
  sx: number;
  sy: number;
};

export const FOV = 20;

const mid = 4.7;
const base = { az: 29, el: 9.5, tx: 0, ty: mid, tz: 0, sx: 0, sy: 0 };
export const views = {
  hero: { ...base, mh: 19.6, mw: 12.6, sy: 0.19 },
  heroMobile: { ...base, mh: 17.6, mw: 12.6, sy: 0.14 },
  materials: { ...base, el: 13, mh: 14.4, mw: 12.8, ty: 4.6, sy: -0.035 },
  exploded: { ...base, el: 13, mh: 21, mw: 13, ty: 8.3 },
  roof: { ...base, az: 26, el: 26, mh: 4.2, mw: 5, tx: 1.4, ty: 7, tz: 1.6 },
} satisfies Record<string, View>;
export type CameraPreset = keyof typeof views;

/** Everything the scene reads each frame. Animate it directly, then call `touch`. */
export type SceneState = {
  view: View;
  explode: number;
  dark: number; // 0 = white studio, 1 = black studio
  dims: number[]; // brightness of [body, rafters, membrane, battens, cover, ridge]
  frames: number; // frames still to draw; 0 lets the canvas rest
};

export const createSceneState = (view: View, init: Partial<SceneState> = {}): SceneState => ({
  view: { ...view },
  explode: 0,
  dark: 0,
  dims: [1, 1, 1, 1, 1, 1],
  frames: 4,
  ...init,
});

export const touch = (s: SceneState, frames = 1) => {
  s.frames = Math.max(s.frames, frames);
};

