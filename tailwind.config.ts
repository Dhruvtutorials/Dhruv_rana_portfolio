import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "#040306",
        night: "#140C23",
        "night-edge": "#0C0815",
        canvas: "#EDECF1",
        silhouette: "#E8E6F0",
        ink: "#0B0911",
        lavender: "#B4A1FB",
        mute: "#A4A2A9",
        "mute-2": "#9B98A8",
      },
      fontFamily: {
        display: ["var(--f-display)"],
        mono: ["var(--f-mono)"],
        blackletter: ["var(--f-blackletter)"],
      },
    },
  },
  plugins: [],
};

export default config;
