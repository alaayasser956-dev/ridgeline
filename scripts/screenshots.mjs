/**
 * Captures every section, and the build at 0, 20, 35, 55, 75, 90 and 100%, at
 * phone, tablet and laptop sizes. Also reports console errors and any sideways
 * scroll. Usage: npm run check -- [390|768|1440] [section names]
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const args = process.argv.slice(2);
const sizes = [[390, 844], [768, 1024], [1440, 900]].filter(
  ([w]) => !args.some((a) => /^\d+$/.test(a)) || args.includes(String(w)),
);
const names = args.filter((a) => !/^\d+$/.test(a));
const want = (n) => !names.length || names.some((a) => n.startsWith(a));

await mkdir("screenshots", { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all(
  sizes.map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    const noise = /GPU stall|GL Driver Message|React DevTools|HMR/;
    page.on("console", (m) => ["error", "warning"].includes(m.type()) && !noise.test(m.text()) && console.log(width, m.type(), m.text().slice(0, 300)));
    page.on("pageerror", (e) => console.log(width, "pageerror", e.message));
    await page.goto(base);
    await page.waitForFunction(() => document.querySelector("canvas")?.closest("[style*='opacity: 1']"), null, { timeout: 60_000 });
    await page.waitForTimeout(1500);

    const shoot = async (name, y, wait = 1100) => {
      if (!want(name)) return;
      await page.evaluate((to) => scrollTo(0, to), y);
      await page.waitForTimeout(wait);
      await page.screenshot({ path: `screenshots/${width}-${name}.png` });
    };
    const top = (sel) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
    await shoot("hero", 0);
    await shoot("hero-60", height * 0.6);
    const start = await top("#build");
    const len = (await page.evaluate(() => document.querySelector("#build").offsetHeight)) - height;
    for (const p of [0, 20, 35, 38, 46, 55, 62, 70, 75, 85, 90, 94, 100])
      await shoot(`build-${String(p).padStart(3, "0")}`, start + (len * p) / 100);
    for (const [name, sel] of [["numbers", "[aria-labelledby=numbers-title]"], ["materials", "#materials"], ["services", "#services"], ["projects", "#projects"], ["quote", "#quote"], ["footer", "footer"]])
      if (want(name)) {
        const y = name === "footer" ? 1e6 : await top(sel);
        await shoot(name, y, name === "materials" ? 9000 : 2200);
        const h = await page.evaluate((s) => document.querySelector(s).offsetHeight, sel);
        for (let i = 1; i * height * 0.85 < h - height * 0.5 && name !== "footer"; i++) await shoot(`${name}-${i + 1}`, y + i * height * 0.85, 2000);
      }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(`${width}x${height}`, wide > 0 ? `SCROLLS SIDEWAYS by ${wide}px` : "no sideways scroll");
    await page.close();
  }),
);
await browser.close();
