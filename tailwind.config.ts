import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0f0f0f",
        surface: "#1c1c1c",
        "surface-2": "#272727",
        border: "#303030",
        "border-input": "#6b6b6b",
        text: "#f1f1f1",
        "text-muted": "#aaaaaa",
        accent: "#4f46e5",
        "accent-text": "#818cf8",
        "on-accent": "#ffffff",
        danger: "#f87171",
        success: "#34d399",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "16px",
        card: "12px",
        pill: "999px",
      },
      maxWidth: {
        content: "1750px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.4)",
        pop: "0 12px 32px rgba(0,0,0,.6)",
      },
    },
  },
  plugins: [],
};
export default config;
