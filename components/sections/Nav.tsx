"use client";

import { useEffect, useRef, useState } from "react";
import { PillLink } from "@/components/ui/PillLink";
import { site } from "@/content/site";
import { scroller } from "@/lib/motion";

export function Nav() {
  const { nav, contact, name } = site;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  // While the menu is open the page behind it is inert and does not scroll.
  useEffect(() => {
    if (!open) return;
    const behind = document.querySelectorAll<HTMLElement>("main, footer");
    behind.forEach((e) => (e.inert = true));
    scroller.lenis?.stop();
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const wide = matchMedia("(min-width: 834px)");
    const close = () => setOpen(false);
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      behind.forEach((e) => (e.inert = false));
      document.body.style.overflow = "";
      scroller.lenis?.start();
      removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <>
      <header className="nav fixed inset-x-0 top-0 z-50 h-nav">
        <nav aria-label="Main" className="shell flex h-full items-center justify-between">
          <a href="#top" className="flex min-h-11 items-center text-[19px] font-semibold tracking-[-0.03em]">
            {name}
          </a>
          <ul className="hidden items-center gap-9 text-small min-[834px]:flex">
            {nav.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="flex min-h-11 items-center opacity-85 hover:opacity-100">{l.label}</a>
              </li>
            ))}
          </ul>
          <PillLink href={nav.cta.href} className="relative !min-h-0 h-8 !px-4 !text-small after:absolute after:-inset-1.5 max-[833px]:hidden">
            {nav.cta.label}
          </PillLink>
          <div className="flex items-center gap-2 min-[834px]:hidden">
            <PillLink href={contact.phoneHref} className="relative !min-h-0 h-8 !px-4 !text-small after:absolute after:-inset-1.5">
              {nav.call}
            </PillLink>
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? nav.closeMenu : nav.openMenu}
              onClick={() => setOpen((v) => !v)}
              className="-mr-3 grid size-11 place-items-center"
            >
              <span aria-hidden="true" className="relative block h-2.5 w-[18px]">
                <span className={`absolute left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ${open ? "top-1 -rotate-45" : "top-[8.5px]"}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>
      <div id="menu" hidden={!open} className="fixed inset-0 z-40 overflow-y-auto bg-white pt-nav">
        <ul className="shell pt-8">
          {[...nav.links, nav.cta].map((l) => (
            <li key={l.href} className="border-b border-line">
              <a
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-16 items-center text-title"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
