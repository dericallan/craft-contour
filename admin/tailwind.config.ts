import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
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
    },
  },
  plugins: [],
};

export default config;
