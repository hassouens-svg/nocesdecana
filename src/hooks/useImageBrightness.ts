import { useEffect, useState } from "react";

/**
 * Loads an image via canvas, downsamples it, and returns its perceived
 * brightness on a 0..1 scale, plus a boolean `isDark` (< 0.5).
 *
 * Falls back to `null` while loading or if the image can't be read
 * (CORS, missing url…). Consumers should treat `null` as "unknown".
 */
export function useImageBrightness(url?: string | null) {
  const [brightness, setBrightness] = useState<number | null>(null);

  useEffect(() => {
    setBrightness(null);
    if (!url) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const w = 24, h = 24;
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let sum = 0, n = 0;
        for (let i = 0; i < data.length; i += 4) {
          // Perceived luminance (Rec. 601)
          sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          n++;
        }
        setBrightness(n ? sum / n : null);
      } catch {
        setBrightness(null);
      }
    };
    img.onerror = () => { if (!cancelled) setBrightness(null); };
    img.src = url;
    return () => { cancelled = true; };
  }, [url]);

  return {
    brightness,
    isDark: brightness !== null && brightness < 0.5,
    isLight: brightness !== null && brightness >= 0.5,
  };
}
