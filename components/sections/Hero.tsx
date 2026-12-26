import { PillLink } from "@/components/ui/PillLink";
import { site } from "@/content/site";

export function Hero() {
  const { title, line, primary, secondary } = site.hero;
  return (
    <section id="top" aria-labelledby="hero-title" className="absolute inset-x-0 top-0 h-svh">
      <div data-hero-text className="shell pt-[calc(var(--spacing-nav)+clamp(28px,5.2svh,56px))] text-center">
        <h1 id="hero-title" className="rise text-hero">{title}</h1>
        <p className="rise mt-2 text-title text-muted [animation-delay:80ms]">{line}</p>
        <div className="rise mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 [animation-delay:160ms]">
          <PillLink href={primary.href}>{primary.label}</PillLink>
          <a href={secondary.href} className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
            {secondary.label}
          </a>
        </div>
      </div>
    </section>
  );
}
