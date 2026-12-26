import type { ComponentProps } from "react";

export const pill =
  "pill inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 text-body text-white transition-opacity hover:opacity-88 disabled:opacity-60";

export function PillLink({ className = "", ...props }: ComponentProps<"a">) {
  return <a className={`${pill} ${className}`} {...props} />;
}
