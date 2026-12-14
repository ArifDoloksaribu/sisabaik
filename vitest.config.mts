import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    // Cache modul di disk (node_modules/.vitest-cache) kadang membuat run gagal dengan
    // "Cannot read properties of undefined (reading 'config')". Lihat docs/decisions.md.
    fsModuleCache: false,
  },
});
