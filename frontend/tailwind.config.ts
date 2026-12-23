import type { Config } from "tailwindcss";

// Color palette from docs/design.md.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#3157D5", hover: "#2647B8", tint: "#EEF2FF" },
        background: "#F6F8FC",
        surface: { DEFAULT: "#FFFFFF", subtle: "#F8FAFD" },
        ink: { DEFAULT: "#172033", secondary: "#667085", muted: "#98A2B3" },
        border: "#E6EAF0",
        success: { DEFAULT: "#159A70", tint: "#EAF7F1" },
        danger: { DEFAULT: "#D94B55", tint: "#FCEEEF" },
        warning: "#C58A25",
        info: "#3977C9",
      },
    },
  },
} satisfies Config;
