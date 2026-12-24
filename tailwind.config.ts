import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forge: {
          950: "#10120f",
          900: "#171a16",
          800: "#22271f",
          700: "#30382b",
          500: "#a5b88a",
          400: "#c4d5a7"
        }
      }
    }
  },
  plugins: []
};

export default config;
