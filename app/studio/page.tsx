import { notFound } from "next/navigation";
import { Studio } from "./Studio";

export const metadata = { robots: { index: false } };

/** Development-only photo studio. scripts/render-stills.mjs drives it. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Studio />;
}
