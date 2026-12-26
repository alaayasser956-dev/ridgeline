import { Build } from "@/components/sections/Build";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Materials } from "@/components/sections/Materials";
import { Nav } from "@/components/sections/Nav";
import { Numbers } from "@/components/sections/Numbers";
import { Projects } from "@/components/sections/Projects";
import { Quote } from "@/components/sections/Quote";
import { Services } from "@/components/sections/Services";
import { Stage } from "@/components/Stage";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
import { site } from "@/content/site";

export default function Page() {
  return (
    <>
      <a
        href="#main"
        className="fixed top-2 left-2 z-[60] -translate-y-20 rounded-full bg-ink px-5 py-2.5 text-white focus:translate-y-0"
      >
        {site.nav.skip}
      </a>
      <SmoothScroll />
      <Nav />
      <main id="main">
        <Stage>
          <Hero />
          <Build />
        </Stage>
        <Numbers />
        <Materials />
        <Services />
        <Projects />
        <Quote />
      </main>
      <Footer />
    </>
  );
}
