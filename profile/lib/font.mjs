import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const profileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontPath = path.join(profileDir, "fonts", "JetBrainsMono-Regular.ttf");

let fontBuffer;
const cache = new Map();

async function loadFont() {
  if (!fontBuffer) fontBuffer = await readFile(fontPath);
  return fontBuffer;
}

export async function fontFace(chars) {
  const unique = [...new Set(chars)].sort().join("");
  const key = unique || " ";
  if (!cache.has(key)) {
    const subset = await subsetFont(await loadFont(), key, { targetFormat: "woff2" });
    cache.set(key, subset.toString("base64"));
  }
  return `@font-face{font-family:"JetBrains Mono";src:url("data:font/woff2;base64,${cache.get(key)}") format("woff2");font-weight:400;font-style:normal;}`;
}
