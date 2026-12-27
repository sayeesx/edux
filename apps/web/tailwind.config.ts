import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-display)",
          "var(--font-malayalam)",
          "sans-serif",
        ],
        display: [
          "var(--font-display)",
          "var(--font-malayalam)",
          "sans-serif",
        ],
        num: [
          "var(--font-geist-sans)",
          "var(--font-display)",
          "sans-serif",
        ],
        mono: [
          "var(--font-geist-sans)",
          "var(--font-display)",
          "sans-serif",
        ],
      },
      colors: {
        paper: "#FAFAFA",
        canvas: "#F4F4F5",
        ink: "#09090B",
        brand: {
          DEFAULT: "#0F766E",
          dark: "#115E59",
          light: "#CCFBF1",
        },
        accent: {
          DEFAULT: "#D97706",
          light: "#FEF3C7",
        },
      },
    },
  },
  plugins: [],
};

export default config;
