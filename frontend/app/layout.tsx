import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";

import { AuthProvider } from "@/lib/auth/AuthContext";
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
      <body className="bg-ivory font-body text-charcoal">
        <AuthProvider>
          <HeaderNav />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
