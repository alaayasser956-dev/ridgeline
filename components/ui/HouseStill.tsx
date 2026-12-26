import { asset } from "@/lib/asset";
import type { View } from "@/components/three/scene";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * A pre-rendered house placed exactly where the live camera would draw it, so
 * the swap from still to 3D is invisible. `box` is the size of the picture in
 * metres. The parent must set `container-type: size`.
 */
export function HouseStill({
  view, src, box, media, alt = "", className = "", priority = false,
}: {
  view: View;
  src: string;
  box: [number, number];
  /** Only download the picture when this media query matches. */
  media?: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const metre = `min(100cqh / ${view.mh}, 100cqw / ${view.mw})`;
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media ? BLANK : asset(src)}
      alt={alt}
      width={box[0] * 100}
      height={box[1] * 100}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      loading={priority ? "eager" : "lazy"}
      className={`absolute max-w-none -translate-x-1/2 -translate-y-1/2 ${className}`}
      style={{
        width: `calc(${metre} * ${box[0]})`,
        height: `calc(${metre} * ${box[1]})`,
        left: `${50 + view.sx * 100}%`,
        top: `${50 + view.sy * 100}%`,
      }}
    />
  );
  if (!media) return img;
  return (
    <picture>
      <source media={media} srcSet={asset(src)} />
      {img}
    </picture>
  );
}
