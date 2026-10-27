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
        // Deep luxury dark palette matching the reference image
        paper: "#0C0A09", // Deepest smoky charcoal background
        "paper-dim": "#14110E", // Elevated charcoal/graphite surface
        "paper-card": "#1C1814", // Card dark surface
        "paper-glass": "rgba(28, 24, 20, 0.65)", // Frosted glassmorphic card fill
        ink: "#FDFBF7", // Crisp warm white primary text
        "ink-soft": "#A8A29E", // Muted stone secondary text
        "ink-muted": "#78716C", // Low-contrast tertiary text
        line: "rgba(255, 255, 255, 0.08)", // Subtle translucent borders
        "line-bright": "rgba(255, 255, 255, 0.16)",

        // Primary vibrant food orange
        chili: {
          DEFAULT: "#F97316",
          50: "#FFF7ED",
          100: "#FFEDD5",
          200: "#FED7AA",
          300: "#FDBA74",
          400: "#FB923C",
          500: "#F97316",
          600: "#EA580C",
          700: "#C2410C",
          800: "#9A3412",
          900: "#7C2D12",
        },

        // Warm golden amber for highlights & badges
        turmeric: {
          DEFAULT: "#F59E0B",
          50: "#FFFBEB",
          100: "#FEF3C7",
          400: "#FBBF24",
          500: "#F59E0B",
          600: "#D97706",
          700: "#B45309",
        },

        // Restrained emerald for savings & best prices
        curry: {
          DEFAULT: "#10B981",
          50: "#ECFDF5",
          400: "#34D399",
          500: "#10B981",
          600: "#059669",
        },
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
      boxShadow: {
        card: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.1)",
        "glow-orange": "0 0 25px -4px rgba(249, 115, 22, 0.35)",
        "glow-sm": "0 0 15px -3px rgba(249, 115, 22, 0.25)",
        pop: "0 4px 14px 0 rgba(249, 115, 22, 0.39)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        "pulse-glow": "pulse-glow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
