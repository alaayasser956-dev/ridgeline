"use client";

import { useEffect, useRef } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";
import { gsap, prefersReducedMotion } from "@/lib/motion";

const format = (n: number) => Math.round(n).toLocaleString("en-GB");

export function Numbers() {
  const root = useRef<HTMLElement>(null);
  const { heading, items, note } = site.numbers;

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const to = Number(el.dataset.count);
        const n = { v: 0 };
        gsap.to(n, {
          v: to,
          duration: 1.6,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true, onEnter: () => (el.textContent = "0") },
          onUpdate: () => { el.textContent = format(n.v); },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} aria-labelledby="numbers-title" className="relative bg-white py-section">
      <h2 id="numbers-title" className="sr-only">{heading}</h2>
      <div className="shell">
        <Reveal className="grid gap-14 text-center md:grid-cols-3 md:gap-6">
          {items.map((i) => (
            <p key={i.label}>
              <span className="sr-only">{format(i.value)} {i.label}</span>
              <span aria-hidden="true">
                <span
                  data-count={i.value}
                  className="block text-[clamp(84px,10.5vw,144px)] leading-none font-semibold tracking-[-0.05em] tabular-nums"
                >
                  {format(i.value)}
                </span>
                <span className="mt-3 block text-lead">{i.label}</span>
              </span>
            </p>
          ))}
        </Reveal>
        <p className="mt-16 text-center text-small text-muted">{note}</p>
      </div>
    </section>
  );
}
