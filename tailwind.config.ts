import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media", // Automatically follows phone OS Light / Dark theme
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg)",
        foreground: "var(--fg)",
        card: "var(--card)",
        "card-foreground": "var(--card-fg)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-fg)",
        border: "var(--border)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-fg)",
      },
    },
  },
  plugins: [],
};
export default config;
