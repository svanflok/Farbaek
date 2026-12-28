import Image from "next/image";

/**
 * The owner-supplied Farbaek logo (ADR 0383): the kitten, traced from the owner's drawing and never redrawn
 * (public/brand/farbaek-logo-v3.svg, made by `node scripts/brand/kitten.mjs`). It sits directly on the page: no frame, filter
 * or recolouring. It carries its own thin white cut edge, like a sticker, which can't be seen on white and is what shows a
 * black kitten on a dark page. For the figure that moves, see `Kitten` (./kitten/kitten.tsx).
 */
export const LOGO = { src: "/brand/farbaek-logo-v3.svg", width: 848, height: 1088 } as const;

/** Beside the written name, pass `alt=""`: otherwise a screen reader says it twice. */
export function BrandLogo({ height = 36, className = "", preload = false, alt = "Farbaek" }: { height?: number; className?: string; preload?: boolean; alt?: string }) {
  const width = Math.round((height * LOGO.width) / LOGO.height);
  // A vector file: there is nothing for the image service to resize.
  return <Image src={LOGO.src} alt={alt} width={width} height={height} preload={preload} unoptimized className={`shrink-0 ${className}`} />;
}
