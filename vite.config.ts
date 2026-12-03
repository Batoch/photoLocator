/// <reference types="vitest/config" />
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/** Files that are not precached for offline use (downloaded on demand, then cached). */
const NOT_PRECACHED = [/heic-to/, /\.map$/, /^CNAME$/];

/**
 * Emits sw.js from src/sw/sw.js with the list of built files to precache
 * and a version that changes whenever one of them does.
 */
function serviceWorker(): Plugin {
  return {
    name: "photolocator:service-worker",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const publicFiles = readdirSync("public", { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile())
        .map((d) => `${d.parentPath.replace(/^public\/?/, "")}${d.parentPath === "public" ? "" : "/"}${d.name}`);
      const files = [...Object.keys(bundle), ...publicFiles].filter((f) => !NOT_PRECACHED.some((re) => re.test(f)));
      const hash = createHash("sha256");
      for (const f of files.toSorted()) {
        hash.update(f);
        const out = bundle[f];
        if (out?.type === "asset") hash.update(out.source);
        else if (!out) hash.update(readFileSync(`public/${f}`));
      }
      // index.html is served for "./".
      const urls = files.map((f) => (f === "index.html" ? "./" : `./${f}`));
      const source = readFileSync("src/sw/sw.js", "utf8")
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace("__PRECACHE__", JSON.stringify(urls));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    // MapLibre (~1 MB) and the HEIC decoder (~3 MB) are their own chunks, loaded only when needed.
    chunkSizeWarningLimit: 3500,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
