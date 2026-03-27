import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        body: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      colors: {
        bg: {
          base: "#09090B",
          card: "#111113",
          elevated: "#18181C",
        },
        border: {
          subtle: "#1E1E24",
          DEFAULT: "#2A2A32",
          strong: "#3A3A45",
        },
        text: {
          primary: "#F4F0E8",
          secondary: "#A1A1AB",
          muted: "#52525B",
        },
        accent: {
          gold: "#D4A853",
          "gold-dim": "#A07838",
          "gold-bright": "#E8C06A",
        },
        status: {
          running: "#4ADE80",
          stopped: "#F97316",
          error: "#EF4444",
          idle: "#71717A",
        },
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
