// Reads the theme tokens from styles.css and checks WCAG contrast for every text/button pair.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
function tokens(theme: string): Record<string, string> {
  const re = theme === "clinical" ? /:root,\s*:root\[data-theme="clinical"\]\s*\{([^}]*)\}/ : new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`);
  const body = css.match(re)?.[1] ?? "";
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
}
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const TEXT_PAIRS: [string, string][] = [
  ["text", "bg"], ["text", "surface"], ["muted", "bg"], ["muted", "surface"],
  ["primary", "surface"], ["primary", "bg"], ["secondary", "surface"], ["secondary", "bg"],
  ["primary-fg", "primary"], ["primary-fg", "primary-hover"], ["accent-fg", "accent"], ["accent-fg", "accent-hover"],
  ["sev-minor-text", "surface"], ["sev-moderate-text", "surface"], ["sev-major-text", "surface"], ["sev-none-text", "surface"],
  ["banner-fg", "banner"], ["text", "soft"], ["text", "panel"], ["muted", "soft"], ["muted", "panel"],
  ["sev-minor-text", "bg"], ["sev-moderate-text", "bg"], ["sev-major-text", "bg"],
  ["sev-minor-text", "soft"], ["sev-moderate-text", "soft"], ["sev-major-text", "soft"],
];
const GRAPHIC_PAIRS: [string, string][] = [
  ["sev-minor", "surface"], ["sev-moderate", "surface"], ["sev-major", "surface"], ["focus", "bg"], ["focus", "surface"], ["field", "surface"], ["field", "bg"],
];

describe.each(["clinical", "teal", "violet", "sage", "sand", "contrast"])("theme %s", (theme) => {
  const t = tokens(theme);
  it("defines every token used", () => {
    for (const [a, b] of [...TEXT_PAIRS, ...GRAPHIC_PAIRS]) {
      expect(t[a], a).toBeDefined();
      expect(t[b], b).toBeDefined();
    }
  });
  it.each(TEXT_PAIRS)("text %s on %s is at least 4.5:1", (a, b) => {
    expect(ratio(t[a], t[b])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(GRAPHIC_PAIRS)("graphic %s on %s is at least 3:1", (a, b) => {
    expect(ratio(t[a], t[b])).toBeGreaterThanOrEqual(3);
  });
});
