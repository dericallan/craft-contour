import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF7F2",
        "warm-beige": "#EDE3D3",
        "dusty-rose": "#C9A0A0",
        "sage-green": "#A3B18A",
        "matte-gold": "#B7975A",
        charcoal: "#2B2A28",
      },
      fontFamily: {
        display: ["var(--font-playfair)", "serif"],
        body: ["var(--font-poppins)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
