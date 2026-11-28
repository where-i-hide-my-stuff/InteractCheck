import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

// `npm run build`         -> site in dist/ (path URLs: /library/warfarin)
// `npm run build:preview` -> one self-contained HTML file in dist-preview/ (hash URLs: #library)
export default defineConfig(({ mode }) => ({
  plugins: mode === "preview" ? [react(), viteSingleFile()] : [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { outDir: mode === "preview" ? "dist-preview" : "dist" },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
}));
