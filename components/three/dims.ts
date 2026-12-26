/** Real-world dimensions of the house, in metres, and the roof plane maths. */
export const PITCH = (40 * Math.PI) / 180;
export const SIN = Math.sin(PITCH);
export const COS = Math.cos(PITCH);
export const TAN = Math.tan(PITCH);

export const W = 9; // along the ridge (x)
export const D = 6.6; // gable span (z)
export const WALL = 0.3;
export const EAVES = 5.2;
export const APEX = EAVES + (D / 2) * TAN; // underside of rafters at the ridge
export const VERGE_X = W / 2 + 0.1; // how far the roof runs past each gable
export const EAVE_Z = D / 2 + 0.3;

/** Build-up measured square to the slope, from the underside of the rafters. */
export const N = {
  rafter: 0,
  membrane: 0.152,
  batten: 0.162,
  cover: 0.19,
  ridge: 0.232,
};

export const CHIMNEY = { x: -2.65, w: 0.95, d: 0.7, top: 9.55 };

/** Vertical gap between neighbouring layers when fully exploded. */
export const LIFT = 1.32;

/** Distance down the slope at which offset plane n reaches horizontal distance z. */
export const slopeAt = (n: number, z: number) => (z - n * SIN) / COS;
/** Distance down the slope at which offset plane n meets the ridge line. */
export const slopeTop = (n: number) => -n * TAN;
/** World height of a point on the roof at horizontal distance z, offset n. */
export const roofY = (z: number, n: number) => APEX + n / COS - Math.abs(z) * TAN;

/** Small deterministic random generator, so every render matches. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
