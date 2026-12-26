"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createSceneState, touch, views } from "@/components/three/scene";
import { HouseStill } from "@/components/ui/HouseStill";
import { Reveal } from "@/components/ui/Reveal";
import { site, type RoofMaterial } from "@/content/site";
import { asset } from "@/lib/asset";
import { gsap, hasWebGL, isLowPower, prefersReducedMotion } from "@/lib/motion";

const HouseCanvas = dynamic(() => import("@/components/three/HouseCanvas"), { ssr: false });

const REST = views.materials.az;
const LIMIT = 34;
const FINISHES: RoofMaterial[] = ["slate", "clay", "zinc"];

export function Materials() {
  const { title, hint, legend, items } = site.materials;
  const [finish, setFinish] = useState<RoofMaterial>("slate");
  const [state] = useState(() => createSceneState(views.materials));
  const [mode, setMode] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [active, setActive] = useState(false);
  const [quality, setQuality] = useState({ low: true, reduced: false });
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; az: number } | null>(null);
  const target = useRef(REST);
  const current = items.find((i) => i.id === finish)!;
  const fail = useCallback(() => setMode("failed"), []);

  // Load a little before the section arrives; draw only while it is on screen.
  useEffect(() => {
    const el = box.current!;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      if (!hasWebGL()) return setMode("failed");
      setQuality({ low: isLowPower(), reduced: prefersReducedMotion() });
      setMode("loading");
    }, { rootMargin: "120%" });
    const seen = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "120%" });
    near.observe(el);
    seen.observe(el);
    return () => {
      near.disconnect();
      seen.disconnect();
      gsap.killTweensOf(state.view);
    };
  }, [state]);

  const turn = (az: number, duration = 0.7) => {
    target.current = gsap.utils.clamp(REST - LIMIT, REST + LIMIT, az);
    box.current!.setAttribute("aria-valuenow", String(Math.round(target.current - REST)));
    gsap.to(state.view, {
      az: target.current, duration, ease: "power3.out", overwrite: true, onUpdate: () => touch(state),
    });
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    drag.current = { x: e.clientX, az: target.current };
    box.current!.setPointerCapture(e.pointerId);
  };
  const moveTo = (e: PointerEvent) => {
    if (drag.current) turn(drag.current.az - (e.clientX - drag.current.x) * 0.16);
  };
  const up = () => (drag.current = null);
  const keys = (e: KeyboardEvent) => {
    const d = { ArrowLeft: 8, ArrowRight: -8 }[e.key];
    if (e.key === "Home") turn(REST);
    else if (d) turn(target.current + d);
    else return;
    e.preventDefault();
  };

  const ready = mode === "ready";
  return (
    <section id="materials" aria-labelledby="materials-title" className="overflow-x-clip bg-mist py-section">
      <Reveal className="shell text-center">
        <h2 id="materials-title" className="text-section">{title}</h2>
        <p className="mt-4 text-lead text-muted">{hint}</p>
      </Reveal>

      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={`House with a ${current.name} roof. Turn it with the arrow keys`}
        aria-valuemin={-LIMIT}
        aria-valuemax={LIMIT}
        aria-valuenow={0}
        onPointerDown={down}
        onPointerMove={moveTo}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={keys}
        className="relative mt-4 h-[clamp(360px,110vw,min(660px,max(52svh,420px)))] cursor-grab touch-pan-y select-none active:cursor-grabbing"
        style={{ containerType: "size" }}
      >
        <div className="absolute inset-0 transition-opacity duration-300" style={ready ? { opacity: 0, transitionDelay: "500ms" } : undefined}>
          <HouseStill
            view={views.materials}
            src={`/stills/materials-${mode === "failed" ? finish : "slate"}.webp`}
            box={[23, 14.4]}
            className="pointer-events-none"
          />
        </div>
        {(mode === "loading" || ready) && (
          <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: ready ? 1 : 0 }}>
            <HouseCanvas
              state={state} active={active} material={finish} finishes={FINISHES}
              low={quality.low} reducedMotion={quality.reduced} onReady={() => setMode("ready")} onFail={fail}
            />
          </div>
        )}
      </div>

      <div className="shell mt-4 text-center">
        <fieldset>
          <legend className="sr-only">{legend}</legend>
          <div className="flex justify-center gap-6">
            {items.map((i) => (
              <label key={i.id} className="relative">
                <input
                  type="radio" name="finish" value={i.id} checked={finish === i.id}
                  onChange={() => setFinish(i.id)} className="peer sr-only"
                />
                <span className="block size-16 rounded-full border-2 border-transparent p-1 transition-colors peer-checked:border-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent">
                  <Image src={asset(i.swatch)} alt="" width={112} height={112} className="size-full rounded-full object-cover" />
                </span>
                <span className="sr-only">{i.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite" className="mt-6">
          <p className="text-title">{current.name}</p>
          <p className="mt-1 text-lead text-muted">{current.line}</p>
        </div>
      </div>
    </section>
  );
}
