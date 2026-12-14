/**
 * Menjalankan vitest dari cwd dengan huruf drive yang benar (Windows).
 * Jika terminal memakai "d:\..." sementara path asli "D:\...", vitest termuat dua kali dan semua suite
 * gagal dengan "Cannot read properties of undefined (reading 'config')". Lihat docs/decisions.md.
 * Pemakaian: `node scripts/vitest.mjs run` (lewat `npm test`). Argumen lain diteruskan ke vitest.
 */
import { realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const cwd = realpathSync.native(process.cwd());
const result = spawnSync(process.execPath, [join(cwd, "node_modules", "vitest", "vitest.mjs"), ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
process.exit(result.status ?? 1);
