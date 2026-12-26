"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createSceneState, touch, views, type SceneState, type View } from "@/components/three/scene";
import { HouseStill } from "@/components/ui/HouseStill";
import { site } from "@/content/site";
import { gsap, hasWebGL, isLowPower, prefersReducedMotion } from "@/lib/motion";

const HouseCanvas = dynamic(() => import("@/components/three/HouseCanvas"), { ssr: false });

/* Camera keys for the build. "Side" puts captions beside the house on landscape
   screens; "stack" puts them underneath on portrait ones. */
type Keys = { hero: View; enter: View; settle: View; open: View; tour: View; close: View };
const side: Keys = {
  hero: views.hero,
  enter: { ...views.hero, mh: 14.2, sy: 0.03 },
  settle: { ...views.hero, mh: 14.8, sy: 0.03, sx: 0.17 },
  open: { ...views.exploded, sx: 0.17, sy: 0.02 },
  tour: { ...views.exploded, az: 21, el: 11, mh: 21.2, ty: 8.5, sx: 0.17, sy: 0.018 },
  close: { ...views.hero, mh: 17.6, sy: 0.14 },
};
const stack: Keys = {
  hero: views.heroMobile,
  enter: { ...views.heroMobile, mw: 11.9, sy: 0.02 },
  settle: { ...views.heroMobile, mw: 12.2, sy: -0.02 },
  open: { ...views.exploded, mh: 27, mw: 12.6, sy: -0.07 },
  tour: { ...views.exploded, az: 21, el: 11, mh: 26.6, mw: 12.6, ty: 8.6, sy: -0.07 },
  close: { ...views.heroMobile, mw: 12.2, sy: 0.08 },
};
const PORTRAIT = "(orientation: portrait)";
const LANDSCAPE = "(orientation: landscape)";

/** Brightness targets that leave one part lit, or all of them. */
const light = (only?: number) =>
  Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, only === undefined || i === only ? 1 : 0.32]));

const HERO_BOX: [number, number] = [23, 12];
const OPEN_BOX: [number, number] = [14, 21];

/**
 * One sticky canvas shared by the hero and the build. Both sections scroll over
 * it, so the house in the build is literally the same house as in the hero.
 */
export function Stage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const black = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const openStill = useRef<HTMLDivElement>(null);
  const [state] = useState<SceneState>(() => createSceneState(views.hero));
  const [mode, setMode] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [low, setLow] = useState(true);
  const [active, setActive] = useState(true);
  const failed = useRef(false);

  const fail = useCallback(() => {
    failed.current = true;
    setMode("failed");
  }, []);

  // Fetch the 3D code once the page itself has settled.
  useEffect(() => {
    const start = () => {
      if (!hasWebGL()) return fail();
      setLow(isLowPower());
      setMode("loading");
    };
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 1200 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, [fail]);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "10%" });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current!;
    const $ = (s: string) => el.querySelectorAll<HTMLElement>(s);
    const html = document.documentElement;

    // Each timeline owns its own values. Whichever section is in charge gets
    // copied to the scene, so crossing the boundary can never mix the two.
    const hero = { view: { ...views.hero }, dark: 0 };
    const build = { view: { ...views.hero }, dark: 1, explode: 0, dims: [1, 1, 1, 1, 1, 1] };
    let buildLine: gsap.core.Timeline | undefined;

    let live = true;
    const sync = () => {
      if (!live) return; // GSAP updates once more while it reverts
      const on = (buildLine?.scrollTrigger?.progress ?? 0) > 0;
      Object.assign(state.view, on ? build.view : hero.view);
      state.dark = on ? build.dark : hero.dark;
      state.explode = on ? build.explode : 0;
      build.dims.forEach((d, i) => (state.dims[i] = on ? d : 1));
      touch(state, 1);
      black.current!.style.opacity = String(state.dark);
      const nav = state.dark > 0.5 ? "dark" : "light";
      if (html.dataset.nav !== nav) html.dataset.nav = nav;
      if (failed.current) {
        const open = Math.min(1, state.explode * 2);
        still.current!.style.opacity = String(1 - open);
        if (openStill.current) openStill.current.style.opacity = String(open);
      }
    };

    const mm = gsap.matchMedia();
    mm.add({ portrait: PORTRAIT, landscape: LANDSCAPE }, (ctx) => {
      const k = ctx.conditions!.portrait ? stack : side;
      Object.assign(hero, { view: { ...k.hero }, dark: 0 });
      Object.assign(build, { view: { ...k.enter }, dark: 1, explode: 0, dims: [1, 1, 1, 1, 1, 1] });

      // Hero: the words leave, the camera eases in, the studio goes dark.
      gsap
        .timeline({
          defaults: { ease: "none" },
          onUpdate: sync,
          scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true },
        })
        .fromTo("[data-hero-text]", { opacity: 1, y: 0 }, { opacity: 0, y: -32, duration: 0.42 }, 0)
        .to(hero.view, { ...k.enter, duration: 1, ease: "sine.inOut" }, 0)
        .to(hero, { dark: 1, duration: 0.42 }, 0.5);

      // Build: one timeline, 100 units long, one unit per percent of the section.
      const tl = (buildLine = gsap.timeline({
        defaults: { ease: "none", immediateRender: false },
        onUpdate: sync,
        scrollTrigger: { trigger: "#build", start: "top top", end: "bottom bottom", scrub: true },
      }));
      const move = (v: View, at: number, duration: number, ease = "sine.inOut") =>
        tl.to(build.view, { ...v, duration, ease }, at);

      move(k.settle, 0, 8);
      tl.to(build, { explode: 1, duration: 25 }, 10);
      move(k.open, 8, 13);
      move(k.tour, 21, 57);

      const captions = $("[data-caption]");
      const step = 8;
      captions.forEach((c, i) => {
        const at = 35 + i * step;
        tl.to(build.dims, { ...light(i + 1), duration: 2 }, at);
        tl.fromTo(c, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.8, ease: "power2.out" }, at + 0.5);
        tl.to(c, { opacity: 0, y: -16, duration: 1.3 }, at + step - 1.3);
      });
      tl.to(build.dims, { ...light(), duration: 3 }, 75);
      tl.to(build, { explode: 0, duration: 17 }, 75);
      move(k.close, 82, 10);
      tl.fromTo("[data-final]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 2, ease: "power2.out" }, 91.5);
      tl.to(build, { dark: 0, duration: 3.5 }, 96);
      tl.fromTo("[data-final-light]", { opacity: 1 }, { opacity: 0, duration: 1.2 }, 97.2);
      tl.fromTo("[data-final-dark]", { opacity: 0 }, { opacity: 1, duration: 1.2 }, 97.2);
      tl.set({}, {}, 100);
      sync();
    }, el);

    if (prefersReducedMotion()) $("[data-caption]").forEach((c) => (c.style.transform = "none"));

    return () => {
      live = false;
      mm.revert();
      delete html.dataset.nav;
    };
  }, [state]);

  const ready = mode === "ready";
  return (
    <div ref={root} className="relative">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <div ref={black} className="absolute inset-0 bg-black opacity-0" />
        <div
          ref={still}
          className="absolute inset-0 transition-opacity duration-300"
          style={{ containerType: "size", ...(ready ? { opacity: 0, transitionDelay: "500ms" } : {}) }}
        >
          <HouseStill
            view={views.hero} src="/stills/hero.webp" media={LANDSCAPE} box={HERO_BOX} alt={site.hero.imageAlt} priority
            className="portrait:hidden"
          />
          <HouseStill
            view={views.heroMobile} src="/stills/hero-mobile.webp" media={PORTRAIT} box={HERO_BOX} alt={site.hero.imageAlt} priority
            className="landscape:hidden"
          />
        </div>
        {mode === "failed" && (
          <div ref={openStill} className="absolute inset-0 opacity-0" style={{ containerType: "size" }}>
            <HouseStill view={side.open} src="/stills/build-open.webp" box={OPEN_BOX} alt={site.build.imageAlt} className="portrait:hidden" />
            <HouseStill view={stack.open} src="/stills/build-open.webp" box={OPEN_BOX} alt={site.build.imageAlt} className="landscape:hidden" />
          </div>
        )}
        {(mode === "loading" || ready) && (
          <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: ready ? 1 : 0 }}>
            <HouseCanvas state={state} active={active} low={low} onReady={() => setMode("ready")} onFail={fail} />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
