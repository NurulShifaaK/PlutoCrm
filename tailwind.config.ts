import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#1E6BFF", dark: "#0B3FB8", navy: "#0F2C7A", soft: "#E8F0FF", sky: "#A9C8FF" },
        ink: { DEFAULT: "#111318", soft: "#5B606B", mute: "#9AA0AB" },
        canvas: "#EEEFF1",
        line: "#E4E6EA",
      },
      borderRadius: { xl2: "1.25rem", xl3: "1.6rem" },
      fontFamily: { sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(16,24,40,.04)" },
    },
  },
  plugins: [],
} satisfies Config;
