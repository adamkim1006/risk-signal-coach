import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#08111f",
        slate: "#11233f",
        mist: "#e7edf7",
        signal: "#8bf0c5",
        ember: "#ff8b6a",
        aurora: "#72b7ff",
        panel: "#0d1728"
      },
      boxShadow: {
        panel: "0 20px 50px rgba(8, 17, 31, 0.16)"
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)"
      }
    }
  },
  plugins: []
};

export default config;
