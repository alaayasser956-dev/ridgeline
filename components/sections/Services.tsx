import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { asset } from "@/lib/asset";
import { site } from "@/content/site";

/* Grid position of each tile, in content order. The first is the large one. */
const layout = [
  { tile: "md:col-span-2 md:row-span-2", image: "aspect-[4/3] md:aspect-auto", sizes: "(min-width: 768px) 800px, 100vw" },
  { tile: "", image: "aspect-[4/3]", sizes: "(min-width: 768px) 400px, 100vw" },
  { tile: "", image: "aspect-[4/3]", sizes: "(min-width: 768px) 400px, 100vw" },
  { tile: "", image: "aspect-[4/3]", sizes: "(min-width: 768px) 400px, 100vw" },
  { tile: "md:col-span-2", image: "aspect-[4/3] md:aspect-auto", sizes: "(min-width: 768px) 800px, 100vw" },
];

export function Services() {
  const { title, items } = site.services;
  return (
    <section id="services" aria-labelledby="services-title" className="bg-white py-section">
      <div className="shell">
        <Reveal>
          <h2 id="services-title" className="text-center text-section">{title}</h2>
        </Reveal>
        <Reveal className="mt-14 grid gap-5 md:grid-cols-3 lg:mt-20">
          {items.map((s, i) => (
            <article key={s.name} className={`flex flex-col overflow-hidden rounded-tile bg-mist ${layout[i].tile}`}>
              <div className={`relative grow ${layout[i].image}`}>
                <Image src={asset(s.image)} alt={s.alt} fill sizes={layout[i].sizes} className="object-cover" />
              </div>
              <div className="p-7 lg:p-8">
                <h3 className="text-title">{s.name}</h3>
                <p className="mt-1.5 text-muted">{s.line}</p>
              </div>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
