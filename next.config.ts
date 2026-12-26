import type { NextConfig } from "next";

/* GitHub Pages serves plain files from a sub-folder, so its build is a static
   export under BASE_PATH. Everywhere else (local, Vercel) this stays unset. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ["three"],
  ...(basePath ? { output: "export", basePath, images: { unoptimized: true } } : {}),
};

export default config;
