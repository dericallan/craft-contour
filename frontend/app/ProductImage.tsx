import Image from "next/image";

interface ProductImageProps {
  url: string;
  alt: string;
  sizes: string;
}

export function ProductImage({ url, alt, sizes }: ProductImageProps) {
  if (url.startsWith("/")) {
    return <Image src={url} alt={alt} fill sizes={sizes} className="object-cover" />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- arbitrary external URLs, no image CDN configured yet
  return <img src={url} alt={alt} className="h-full w-full object-cover" />;
}
