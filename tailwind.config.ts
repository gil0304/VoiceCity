import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#101720",
        fog: "#f4efe7",
        signal: "#f7b267",
        lagoon: "#1e6f73",
        ember: "#d96c4f",
        midnight: "#111827",
      },
      boxShadow: {
        glow: "0 0 36px rgba(247, 178, 103, 0.34)",
        panel: "0 24px 70px rgba(16, 23, 32, 0.18)",
      },
      fontFamily: {
        display: ["Didot", "Hiragino Mincho ProN", "Yu Mincho", "serif"],
        body: ["Avenir Next", "Hiragino Sans", "Yu Gothic", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
