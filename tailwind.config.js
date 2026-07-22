/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#050b16",
          900: "#0a1428",
          800: "#0f1d38",
          700: "#152848",
          600: "#1c3560",
        },
        cyan: {
          400: "#22d3ee",
          300: "#67e8f9",
        },
      },
      fontFamily: {
        display: ["'Sora'", "system-ui", "sans-serif"],
        body: ["'Inter'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(34,211,238,0.15), 0 8px 30px rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};
