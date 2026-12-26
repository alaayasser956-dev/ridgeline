/**
 * Photographs the 3D model for the service tiles, project slider, loading
 * stills and Open Graph image. Start `npm run dev` first, then `npm run stills`.
 * Pass name prefixes to render only some: npm run stills -- service project-2
 * Needs Playwright with Chromium: npx playwright install chromium
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const out = new URL("../public/stills/", import.meta.url).pathname;

const mist = "bg=%23f5f5f7";
const shots = [
  // Loading stills: 100px per metre, matched to the views in components/three/scene.ts
  ["hero", 2300, 1960, "view=hero&sy=0", { crop: 1200 }],
  ["hero-mobile", 2300, 2727, "view=heroMobile&sy=0&mh=27.27&mw=10", { crop: 1200 }],
  ["build-open", 1400, 2100, "view=exploded&explode=1&dark=1"],
  ...["slate", "clay", "zinc"].map((m) => [`materials-${m}`, 2300, 1440, `view=materials&sy=0&material=${m}`]),

  ["swatch-slate", 224, 224, "view=roof&mh=1.05&mw=1&az=0&el=48&ty=6.6"],
  ["swatch-clay", 224, 224, "view=roof&mh=1.05&mw=1&az=0&el=48&ty=6.6&material=clay"],
  ["swatch-zinc", 224, 224, "view=roof&mh=1.5&mw=1&az=0&el=48&ty=6.6&material=zinc"],

  ["service-new-roof", 1600, 1320, `view=roof&${mist}&az=33&el=15&mh=4.7&mw=4&tx=0&ty=7.3&tz=1.4`],
  ["service-repairs", 1200, 900, `view=roof&${mist}&condition=worn&az=12&el=36&mh=2.1&mw=1.5&tx=0.7&ty=6.05&tz=2.7`],
  ["service-flat-roof", 1200, 900, `view=roof&${mist}&extension&az=40&el=24&mh=5.4&mw=4&tx=6.1&ty=2&tz=0.4`],
  ["service-chimney", 1200, 900, `view=roof&${mist}&az=36&el=10&mh=2.9&mw=2.5&tx=-2.6&ty=8.95&tz=0`],
  ["service-gutters", 1800, 1000, `view=roof&${mist}&az=38&el=3&mh=2.5&mw=2&tx=4.2&ty=5.0&tz=3.4`],

  ...["before", "after"].flatMap((s) => {
    const worn = s === "before" ? "&condition=worn" : "";
    return [
      [`project-1-${s}`, 2000, 1250, `view=materials&bg=white&sy=0&mh=14.9${worn}`],
      [`project-2-${s}`, 2000, 1250, `view=materials&bg=white&sy=0&mh=14.9&az=-31&el=15&brick=%23c9a095&material=clay${worn}`],
      [`project-3-${s}`, 2000, 1250, `view=materials&bg=white&sy=0&mh=14.9&az=17&el=17&brick=%23dfe3e6&material=${s === "before" ? "slate" : "zinc"}${worn}`],
    ];
  }),

  ["og", 1200, 630, "view=materials&bg=white&mh=13.4&sx=0.2&sy=0", { file: "../../app/opengraph-image.png", title: true }],
];

const only = process.argv.slice(2);
const queue = shots.filter(([name]) => !only.length || only.some((o) => name.startsWith(o)));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function worker() {
  for (let shot = queue.shift(); shot; shot = queue.shift()) {
    const [name, width, height, query, { crop, file, title } = {}] = shot;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${base}/studio?${query}`);
    await page.waitForSelector("body[data-ready]", { state: "attached", timeout: 60_000 });
    if (title)
      await page.evaluate(() => {
        const d = document.createElement("div");
        d.style.cssText = "position:fixed;left:72px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center";
        d.innerHTML = '<p class="text-hero">Ridgeline.</p><p class="text-title" style="color:#6e6e73;margin-top:12px">The roof, perfected.</p>';
        document.body.append(d);
      });
    await page.waitForTimeout(400);
    const png = await page.screenshot({
      omitBackground: true,
      ...(crop ? { clip: { x: 0, y: Math.round((height - crop) / 2), width, height: crop } } : {}),
    });
    const image = sharp(png);
    const info = file
      ? await image.flatten({ background: "#fff" }).png({ palette: true, quality: 90 }).toFile(out + file)
      : await image.webp({ quality: name.startsWith("swatch") ? 88 : 80, alphaQuality: 90, effort: 6 }).toFile(`${out}${name}.webp`);
    console.log(name.padEnd(20), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
    await page.close();
  }
}
await Promise.all([worker(), worker(), worker()]);
await browser.close();
