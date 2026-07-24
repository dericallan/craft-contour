import Image from "next/image";

interface ProductImageProps {
  url: string;
  alt: string;
  sizes: string;
  /** CSS object-position, e.g. "50% 70%" -- lets a crop stay centered on the
   * actual subject when the container's aspect ratio changes across breakpoints,
   * instead of the browser's plain center-crop default. */
  objectPosition?: string;
}

export function ProductImage({ url, alt, sizes, objectPosition }: ProductImageProps) {
  if (url.startsWith("/")) {
    return (
      <Image
        src={url}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
        style={objectPosition ? { objectPosition } : undefined}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary external URLs, no image CDN configured yet
    <img
      src={url}
      alt={alt}
      className="h-full w-full object-cover"
      style={objectPosition ? { objectPosition } : undefined}
    />
  );
}
