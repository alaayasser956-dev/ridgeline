import { site } from "@/content/site";

/** Captions only. The house and the scroll timeline live in <Stage />. */
export function Build() {
  const { heading, layers, final } = site.build;
  return (
    <section id="build" aria-labelledby="build-title" className="relative h-[300vh] lg:h-[500vh]">
      <h2 id="build-title" className="sr-only">{heading}</h2>
      <div className="sticky top-0 h-svh overflow-hidden">
        <ol>
          {layers.map((l) => (
            <li
              key={l.name}
              data-caption
              className="absolute inset-x-0 opacity-0 portrait:bottom-[max(28px,4svh)] landscape:top-0 landscape:flex landscape:h-full landscape:items-center"
            >
              <div className="shell portrait:text-center">
                <div className="landscape:max-w-[min(38vw,500px)]">
                  <h3 className="text-section text-balance text-mist">{l.name}</h3>
                  <p className="mt-3 text-lead text-mist/75 landscape:mt-5">{l.line}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div data-final className="absolute inset-x-0 top-[calc(var(--spacing-nav)+clamp(28px,8svh,88px))] opacity-0">
          <p className="shell text-center text-section text-balance">
            <span className="grid *:[grid-area:1/1]">
              <span data-final-light className="text-mist">{final}</span>
              <span data-final-dark className="opacity-0" aria-hidden="true">{final}</span>
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
