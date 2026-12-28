import { getImageProps, type StaticImageData } from "next/image";

/**
 * A photograph of one of Farbaek's own screens (ADR 0382), taken at twice the size it is shown and never shrunk to fit: the
 * frame round it crops instead, so its smallest words stay readable. A phone gets its own photograph, taken on a phone's
 * width, because a wide screen made small can't be read.
 */
export function Shot({ wide, small, alt, className = "" }: { wide: StaticImageData; small?: StaticImageData; alt: string; className?: string }) {
  const at = (image: StaticImageData) => getImageProps({ src: image, alt, width: image.width / 2, height: image.height / 2 }).props;
  const large = at(wide);
  const props = small ? at(small) : large;
  return (
    <picture className="contents">
      {small ? <source media="(min-width: 48rem)" srcSet={large.srcSet} width={large.width} height={large.height} /> : null}
      <img {...props} alt={alt} className={`h-auto max-w-none ${className}`} />
    </picture>
  );
}
