import { builders } from "./builders.js";

let cached;

// public/models/manifest.json maps a model name to a .glb file: {"car": "car.glb"}.
// Vite answers a missing file with index.html, so anything that is not a plain object is ignored.
export function manifest() {
  cached ??= fetch("/models/manifest.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((m) => (m && typeof m === "object" && !Array.isArray(m) ? m : {}))
    .catch(() => ({}));
  return cached;
}

export async function modelNames() {
  return [...new Set([...Object.keys(builders), ...Object.keys(await manifest())])].slice(0, 80);
}
