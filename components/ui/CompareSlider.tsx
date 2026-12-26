"use client";

import Image from "next/image";
import { asset } from "@/lib/asset";
import { useRef, type KeyboardEvent, type PointerEvent } from "react";

type Props = {
  before: string;
  after: string;
  beforeAlt: string;
  afterAlt: string;
  label: string;
  beforeLabel: string;
  afterLabel: string;
};

/** Before and after, split at --cut. Dragging writes the CSS variable directly, never React state. */
export function CompareSlider(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const value = useRef(50);
  const dragging = useRef(false);

  const set = (v: number) => {
    value.current = Math.min(100, Math.max(0, v));
    box.current!.style.setProperty("--cut", `${value.current}%`);
    handle.current!.setAttribute("aria-valuenow", String(Math.round(value.current)));
  };
  const at = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  const keys = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    const next = {
      ArrowLeft: value.current - step, ArrowDown: value.current - step,
      ArrowRight: value.current + step, ArrowUp: value.current + step,
      PageDown: value.current - 10, PageUp: value.current + 10, Home: 0, End: 100,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };

  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        if (e.button) return;
        dragging.current = true;
        box.current!.setPointerCapture(e.pointerId);
        if (e.pointerType === "mouse") at(e);
      }}
      onPointerMove={(e) => dragging.current && at(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      className="relative aspect-square cursor-ew-resize touch-pan-y overflow-hidden rounded-tile bg-white select-none sm:aspect-[16/10] lg:aspect-[16/9]"
      style={{ "--cut": "50%" } as React.CSSProperties}
    >
      <Image src={asset(p.after)} alt={p.afterAlt} fill sizes="(min-width: 1200px) 1200px, 100vw" className="object-cover" draggable={false} />
      <div className="absolute inset-0 bg-white [clip-path:inset(0_calc(100%-var(--cut))_0_0)]">
        <Image src={asset(p.before)} alt={p.beforeAlt} fill sizes="(min-width: 1200px) 1200px, 100vw" className="object-cover" draggable={false} />
      </div>
      <span className="absolute bottom-5 left-6 text-small font-semibold">{p.beforeLabel}</span>
      <span className="absolute right-6 bottom-5 text-small font-semibold">{p.afterLabel}</span>
      <div className="pointer-events-none absolute inset-0 translate-x-[var(--cut)]">
        <div className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-ink" />
        <div
          ref={handle}
          role="slider"
          tabIndex={0}
          aria-label={p.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={50}
          onKeyDown={keys}
          className="pointer-events-auto absolute top-1/2 left-0 grid size-12 -translate-1/2 cursor-ew-resize place-items-center rounded-full bg-ink"
        >
          <svg aria-hidden="true" width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 1 1 6l5 5M16 1l5 5-5 5" />
          </svg>
        </div>
      </div>
    </div>
  );
}
