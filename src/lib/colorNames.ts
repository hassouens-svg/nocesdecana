// Small French color-name lookup + palette extraction from an image.

const NAMED_COLORS: { name: string; hex: string }[] = [
  { name: "Blanc", hex: "#ffffff" },
  { name: "Ivoire", hex: "#f5efe0" },
  { name: "Crème", hex: "#f2e8cf" },
  { name: "Beige", hex: "#e4d5b7" },
  { name: "Sable", hex: "#d9c69a" },
  { name: "Or", hex: "#c9a96e" },
  { name: "Doré", hex: "#d4af37" },
  { name: "Champagne", hex: "#e6c9a8" },
  { name: "Nude", hex: "#e3bc9a" },
  { name: "Rose poudré", hex: "#e8c5c1" },
  { name: "Rose", hex: "#f4a6b8" },
  { name: "Vieux rose", hex: "#c08081" },
  { name: "Corail", hex: "#e07a5f" },
  { name: "Terracotta", hex: "#c65d3c" },
  { name: "Rouge", hex: "#c0392b" },
  { name: "Bordeaux", hex: "#6d1a1a" },
  { name: "Bourgogne", hex: "#7a1f2b" },
  { name: "Prune", hex: "#673147" },
  { name: "Violet", hex: "#6a4c93" },
  { name: "Lavande", hex: "#b497bd" },
  { name: "Mauve", hex: "#b784a7" },
  { name: "Bleu ciel", hex: "#a8d0e6" },
  { name: "Bleu poudré", hex: "#9ab5c9" },
  { name: "Bleu roi", hex: "#1e3a8a" },
  { name: "Bleu marine", hex: "#1a2a4f" },
  { name: "Bleu nuit", hex: "#0f1a3a" },
  { name: "Bleu majorelle", hex: "#3c5b8f" },
  { name: "Turquoise", hex: "#4bb5b0" },
  { name: "Vert d'eau", hex: "#b8d8be" },
  { name: "Sauge", hex: "#a3b18a" },
  { name: "Vert olive", hex: "#7d8c4a" },
  { name: "Vert prairie", hex: "#4a7c3a" },
  { name: "Vert émeraude", hex: "#0f6b4a" },
  { name: "Vert sapin", hex: "#1a4c3a" },
  { name: "Vert forêt", hex: "#2a4a2a" },
  { name: "Jaune", hex: "#f2c14e" },
  { name: "Moutarde", hex: "#c9a227" },
  { name: "Orange", hex: "#e8862a" },
  { name: "Brun", hex: "#8b5a2b" },
  { name: "Chocolat", hex: "#4a2c1a" },
  { name: "Taupe", hex: "#8a7a6b" },
  { name: "Gris", hex: "#9a9a9a" },
  { name: "Gris perle", hex: "#c8c6c1" },
  { name: "Anthracite", hex: "#3a3a3a" },
  { name: "Noir", hex: "#111111" },
];

function hexToRgb(h: string) {
  const s = h.replace("#", "");
  const n = s.length === 3 ? s.split("").map(c => c + c).join("") : s;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

// perceptual-ish distance
function dist(a: number[], b: number[]) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return 0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
}

export function nameFromHex(hex: string): string {
  const rgb = hexToRgb(hex);
  let best = NAMED_COLORS[0], bestD = Infinity;
  for (const c of NAMED_COLORS) {
    const d = dist(rgb, hexToRgb(c.hex));
    if (d < bestD) { bestD = d; best = c; }
  }
  return best.name;
}

function toHex(r: number, g: number, b: number) {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Extract up to `count` dominant, visually distinct colors from an image URL/DataURL. */
export async function extractPaletteFromImage(src: string, count = 5): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => reject(new Error("Impossible de lire l'image"));
    img.onload = () => {
      try {
        const W = 80, H = Math.max(1, Math.round((img.height / img.width) * 80));
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, W, H);
        const data = ctx.getImageData(0, 0, W, H).data;
        // 4-bit-per-channel bucketing
        const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 200) continue;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          // skip near-white/black extremes so we surface real hues
          const max = Math.max(r, g, b), min = Math.min(r, g, b);
          if (max > 245 && min > 245) continue; // near white
          if (max < 15) continue; // near black
          const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          const cur = buckets.get(key);
          if (cur) { cur.r += r; cur.g += g; cur.b += b; cur.n++; }
          else buckets.set(key, { r, g, b, n: 1 });
        }
        const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
        const picked: number[][] = [];
        for (const s of sorted) {
          const rgb = [Math.round(s.r / s.n), Math.round(s.g / s.n), Math.round(s.b / s.n)];
          if (picked.every(p => dist(p, rgb) > 2500)) picked.push(rgb);
          if (picked.length >= count) break;
        }
        resolve(picked.map(([r, g, b]) => toHex(r, g, b)));
      } catch (e) { reject(e as Error); }
    };
    img.src = src;
  });
}
