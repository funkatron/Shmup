import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const revision = spawnSync("git", ["rev-parse", "--short=7", "HEAD"], { encoding: "utf8" });
const commit = revision.status === 0 ? revision.stdout.trim() : "unknown";
const builtAt = new Date().toISOString().slice(0, 19).replace("T", " ") + " UTC";

// Phaser gets a chunk of its own, so a deploy that changes only game code leaves its file name,
// and the iPad's cached copy, untouched. It ships as one prebuilt file of about 1.2 MB that cannot
// be split further; the warning limit sits just above it, so any other chunk that size still warns.
const phaserChunk = (id: string) => (id.includes("/node_modules/phaser/") ? "phaser" : undefined);
const phaserChunkKilobytes = 1250;

export default defineConfig({
  define: {
    __FLIGHT_BUILD__: JSON.stringify({ version, commit, builtAt }),
  },
  build: {
    chunkSizeWarningLimit: phaserChunkKilobytes,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        timeline: fileURLToPath(new URL("./timeline.html", import.meta.url)),
        controller: fileURLToPath(new URL("./controller.html", import.meta.url)),
      },
      output: {
        manualChunks: phaserChunk,
      },
    },
  },
  preview: {
    headers: { "Cache-Control": "no-store" },
  },
});
