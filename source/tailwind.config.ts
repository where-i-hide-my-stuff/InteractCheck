import type { Config } from "tailwindcss";

// Every colour is a CSS variable set per theme in src/styles.css ([data-theme]).
const v = (name: string) => `var(--${name})`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        border: v("border"),
        panel: v("panel"),
        soft: v("soft"),
        field: v("field"),
        text: v("text"),
        muted: v("muted"),
        primary: { DEFAULT: v("primary"), hover: v("primary-hover"), fg: v("primary-fg") },
        secondary: v("secondary"),
        accent: { DEFAULT: v("accent"), hover: v("accent-hover"), fg: v("accent-fg") },
        focus: v("focus"),
        sev: {
          minor: v("sev-minor"),
          moderate: v("sev-moderate"),
          major: v("sev-major"),
          none: v("sev-none"),
          "minor-text": v("sev-minor-text"),
          "moderate-text": v("sev-moderate-text"),
          "major-text": v("sev-major-text"),
          "none-text": v("sev-none-text"),
        },
        banner: { DEFAULT: v("banner"), fg: v("banner-fg") },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
        ar: ['"IBM Plex Sans Arabic"', '"IBM Plex Sans"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      borderWidth: { DEFAULT: "var(--bw)" },
      maxWidth: { prose: "68ch" },
    },
  },
  plugins: [],
} satisfies Config;
