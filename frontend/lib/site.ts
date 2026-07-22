export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://craft-contour-frontend.vercel.app";

export function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${SITE_URL}${path}`;
}
