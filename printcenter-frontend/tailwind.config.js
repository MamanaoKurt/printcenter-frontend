/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // ---------------------------------------------------------------
      // Design tokens for the "print shop / blueprint" direction:
      //   - blueprint / signal blues carry the professional brand
      //   - "paper" is a cool off-white, not stark #fff, evoking stock
      //   - "registration" is a single deliberate warm accent, used only
      //     for the crop-mark signature motif and destructive actions
      //     (named after the red/orange registration marks print shops
      //     use for plate alignment)
      // ---------------------------------------------------------------
      colors: {
        ink: {
          950: "#0A1628",
          900: "#0F1F38",
          800: "#16294A",
        },
        blueprint: {
          700: "#1E3A6E",
          600: "#25467F",
          500: "#2E5596",
        },
        signal: {
          600: "#2F6FED",
          500: "#3D7BF5",
          400: "#6B9BFA",
          100: "#E4EDFE",
        },
        paper: {
          50: "#F7F8FA",
          100: "#EEF1F5",
          200: "#E2E7EE",
        },
        registration: {
          600: "#D14425",
          500: "#E8542C",
          100: "#FCE6DD",
        },
        slate: {
          50: "#F8FAFC",
          200: "#E2E8F0",
          400: "#94A3B8",
          500: "#64748B",
          600: "#475569",
          700: "#334155",
          800: "#1E293B",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        panel: "0 1px 2px rgba(10, 22, 40, 0.04), 0 8px 24px -12px rgba(10, 22, 40, 0.12)",
        floating: "0 12px 32px -8px rgba(10, 22, 40, 0.28)",
      },
      backgroundImage: {
        "blueprint-grid":
          "linear-gradient(rgba(47,111,237,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(47,111,237,0.06) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "24px 24px",
      },
      keyframes: {
        sweep: {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "10%": { opacity: "1" },
          "100%": { transform: "translateY(100%)", opacity: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        sweep: "sweep 1.1s cubic-bezier(0.4,0,0.2,1)",
        "fade-up": "fade-up 0.35s ease-out",
      },
    },
  },
  plugins: [],
};
