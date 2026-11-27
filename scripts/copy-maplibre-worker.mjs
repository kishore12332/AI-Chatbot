// MapLibre 6 runs its map engine in a Web Worker file that must be served by
// the app. This copies it into /public/maplibre before `dev` and `build`.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/maplibre", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre/maplibre-gl-worker.mjs");
