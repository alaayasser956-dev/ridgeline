# Ridgeline

A single-page site for a premium UK roofing company. Portfolio concept by Bryt Works.
Next.js, TypeScript, Tailwind CSS, React Three Fiber, GSAP and Lenis. No API keys or external assets.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production build use `npm run build`, then `npm start`.

## Edit content

All copy, figures, services and projects are in `content/site.ts`.
Colours, type sizes, spacing and radii are in the `@theme` block of `app/globals.css`.

| Where | What |
| --- | --- |
| `components/sections` | One component per page section |
| `components/Stage.tsx` | The canvas shared by the hero and build, and the scroll timeline |
| `components/three` | The house: dimensions, geometry, textures, materials, lights, camera |
| `lib/quote.ts` | Form validation and submission |

`<House />` takes `explode` (0-1), `material`, `condition`, `camera` and `theme`, and works in any
React Three Fiber canvas. Camera views are in `components/three/scene.ts`.

## Re-render the images

Every picture is a render of the 3D model. After changing the model or a camera view:

```bash
npx playwright install chromium   # once
npm run dev                       # leave running
npm run stills                    # or: npm run stills -- service project-2
```

Shots are listed in `scripts/render-stills.mjs`. They come from `/studio`, which returns 404 in production.
`npm run check` captures every section at three screen sizes into `screenshots/`.

## Connect the form

`submitQuote` in `lib/quote.ts` simulates success and sends nothing. Its comment has the Supabase steps.
When it is live, change `quote.done` in `content/site.ts`, which tells visitors the form is a demo.

## Deploy to Vercel

Push to a Git repository and import it at vercel.com/new. No settings are needed. For a custom domain, set
`NEXT_PUBLIC_SITE_URL` (for example `https://example.co.uk`) so the share image and canonical links use it.

## GitHub Pages

`.github/workflows/pages.yml` publishes every push to `main`. It needs Settings > Pages > Source set to
"GitHub Actions" once. The workflow sets `NEXT_PUBLIC_BASE_PATH`, which switches the build to a static export.
