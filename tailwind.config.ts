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
        sans: ["var(--font-sans)", "DM Sans", "system-ui", "sans-serif"],
      },
      colors: {
        buddy: {
          mint: "#a8e6cf",
          sage: "#88d4ab",
          forest: "#2d5a3d",
          cream: "#fef9f3",
          coral: "#ff8a80",
        },
      },
    },
  },
  plugins: [],
};
export default config;
