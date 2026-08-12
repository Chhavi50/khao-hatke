import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#FBF6EA",
        "paper-dim": "#F3EBD9",
        ink: "#1C1510",
        "ink-soft": "#4A4038",
        line: "#E3D5B8",
        turmeric: {
          DEFAULT: "#E8A100",
          50: "#FDF3DC",
          100: "#FBE7B3",
          400: "#F0B22B",
          500: "#E8A100",
          600: "#C8880A",
          700: "#996809",
        },
        chili: {
          DEFAULT: "#D6402C",
          50: "#FBE7E3",
          400: "#E15D49",
          500: "#D6402C",
          600: "#B23222",
          700: "#8A2519",
        },
        curry: {
          DEFAULT: "#4B7F52",
          50: "#E5EFE3",
          400: "#5F9967",
          500: "#4B7F52",
          600: "#396340",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(28,21,16,0.06), 0 8px 24px -12px rgba(28,21,16,0.18)",
        pop: "0 2px 0 0 rgba(28,21,16,0.9)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
