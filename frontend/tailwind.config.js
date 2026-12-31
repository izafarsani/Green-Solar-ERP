/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["Space Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        navy: {
          DEFAULT: "#14243A",
          950: "#0B1C32",
          900: "#14243A",
          800: "#192A42",
          700: "#213148",
          600: "#2B3C55",
          500: "#38475F",
        },
        solar: {
          DEFAULT: "#16A36A",
          50: "#ECFDF5",
          100: "#C0FFD7",
          400: "#43C084",
          500: "#16A36A",
          600: "#128A59",
          700: "#005232",
          900: "#003921",
        },
        surface: {
          DEFAULT: "#F5F7FA",
          low: "#EFF1F4",
          card: "#FFFFFF",
          border: "#E4E7EC",
          high: "#E0E3E6",
          highest: "#D5D9DF",
        },
        ink: {
          DEFAULT: "#182230",
          muted: "#5F687C",
          subtle: "#8E9194",
        },
        danger: {
          DEFAULT: "#DC3545",
          soft: "#FFDAD6",
          ink: "#93000A",
        },
        warning: {
          DEFAULT: "#F59E0B",
          soft: "#FFEEDB",
          ink: "#402D0C",
        },
      },
    },
  },
  plugins: [],
};
