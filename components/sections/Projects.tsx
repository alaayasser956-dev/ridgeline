"use client";

import { useState } from "react";
import { CompareSlider } from "@/components/ui/CompareSlider";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";

export function Projects() {
  const p = site.projects;
  const [index, setIndex] = useState(0);
  const item = p.items[index];
  const go = (d: number) => setIndex((i) => (i + d + p.items.length) % p.items.length);
  const button =
    "min-h-11 rounded-full border border-ink px-5 transition-colors hover:bg-ink hover:text-white";

  return (
    <section id="projects" aria-labelledby="projects-title" className="bg-mist py-section">
      <div className="shell">
        <Reveal className="text-center">
          <h2 id="projects-title" className="text-section">{p.title}</h2>
          <p className="mt-4 text-small text-muted">{p.note}</p>
        </Reveal>
        <div className="mt-12 lg:mt-16">
          <CompareSlider
            key={index}
            before={item.before}
            after={item.after}
            beforeAlt={`House in ${item.location} before work, with a worn, mossy roof`}
            afterAlt={`The same house with a new ${item.material} roof`}
            label={p.sliderLabel}
            beforeLabel={p.beforeLabel}
            afterLabel={p.afterLabel}
          />
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div aria-live="polite">
            <p className="text-title">{item.location}</p>
            <p className="mt-1 text-muted">{item.material}, {item.duration}</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" className={button} onClick={() => go(-1)}>{p.previous}</button>
            <button type="button" className={button} onClick={() => go(1)}>{p.next}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
