/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0f",
        surface: "#12121a",
        surface2: "#1a1a28",
        border: "#1e1e2e",
        text: "#e8e8f0",
        muted: "#666680",
        pulse: {
          quiet: "#22c55e",
          normal: "#84cc16",
          elevated: "#eab308",
          significant: "#f97316",
          critical: "#ef4444",
        },
        accent: "#22c55e",
      },
      fontFamily: {
        head: ["Syne", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["Space Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
