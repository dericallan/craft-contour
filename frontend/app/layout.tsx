import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Craft & Contour",
  description: "Handcrafted Creations. Beautiful Transformations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${poppins.variable}`}>
      <body className="bg-ivory font-body text-charcoal">
        <header className="border-b border-warm-beige px-6 py-4">
          <nav className="mx-auto flex max-w-6xl items-center justify-between">
            <Link href="/" className="font-display text-lg text-charcoal">
              Craft &amp; Contour
            </Link>
            <Link href="/products" className="text-sm text-charcoal hover:text-matte-gold">
              Shop
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
