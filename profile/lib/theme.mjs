export const themes = {
  light: {
    id: "light",
    card: "#FBF3EC",
    border: "#EAD3CC",
    text: "#1E0B0C",
    secondary: "#7A5E5A",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    face: ["#F1E2DD", "#F8D2CB", "#F7C6BF", "#F4A59C", "#F08A80", "#E1141A", "#9A0B10"],
    accent: "#E1141A",
    hot: "#9A0B10",
  },
  dark: {
    id: "dark",
    card: "#140A0B",
    border: "#2E1A1C",
    text: "#FBF3EC",
    secondary: "#A98F8B",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    face: ["#24100F", "#3C1013", "#5A0D12", "#7A1218", "#9A1218", "#E1141A", "#FF5A5E"],
    accent: "#FF5A5E",
    hot: "#FF5A5E",
  },
};

export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (const char of String(text)) {
    h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  }
  return h >>> 0;
}
