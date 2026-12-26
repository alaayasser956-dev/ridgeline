"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/** The single Lenis instance, so the mobile menu can pause scrolling. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Phones and tablets get fewer slates, smaller textures and a lower pixel ratio. */
export const isLowPower = () => matchMedia("(max-width: 820px), (pointer: coarse)").matches;

export const hasWebGL = () => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

export { gsap, ScrollTrigger };
