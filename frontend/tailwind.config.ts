import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#f3efe6",
        ink: "#1a1814",
        pine: "#1f4d3a",
        deep: "#10261c",
        sand: "#e6dfd0",
        card: "#fffcf7",
        clay: "#b55233",
        gold: "#8d6b2f",
        line: "#ddd4c4",
        mist: "#6d675e",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(26, 24, 20, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
