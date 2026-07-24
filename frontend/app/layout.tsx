import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";

import { AuthProvider } from "@/lib/auth/AuthContext";
import { CartCountProvider } from "@/lib/cart/CartCountContext";
import { Footer } from "./Footer";
import { HeaderNav } from "./HeaderNav";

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
      <body className="flex min-h-screen flex-col bg-ivory font-body text-charcoal">
        <AuthProvider>
          <CartCountProvider>
            <HeaderNav />
            <div className="flex-1">{children}</div>
            <Footer />
          </CartCountProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
