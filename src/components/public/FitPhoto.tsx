import { useEffect, useRef, useState } from "react";

/** Reads an image's natural width/height ratio (null until loaded). */
export function useImageRatio(src?: string | null): number | null {
  const [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => {
    setRatio(null);
    if (!src) return;
    const img = new Image();
    img.onload = () => { if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight); };
    img.src = src;
    return () => { img.onload = null; };
  }, [src]);
  return ratio;
}

/**
 * When the whole photo should be shown instead of filling (and cropping) the frame.
 * - auto: only when cover would crop more than ~30 % of the height;
 * - fit: as soon as heads risk being cut (photo noticeably taller than the frame);
 * - cover: always fill the frame.
 */
export function shouldContain(ratio: number | null, box: number | null, mode: "auto" | "fit" | "cover" = "auto") {
  if (mode === "cover" || ratio == null || box == null) return false;
  return ratio < box * (mode === "fit" ? 0.92 : 0.7);
}

/**
 * Full-bleed photo that adapts to the uploaded image format:
 * - faces-friendly framing (keeps the upper part of the photo, where heads usually are);
 * - when the photo is much taller than its frame (e.g. a portrait photo on a wide screen),
 *   the whole photo is shown over a blurred copy instead of cutting heads off.
 */
export function FitPhoto({ src, imgClassName = "", focus = "50% 30%", mode = "auto", blur = 40, eager }: {
  src: string; imgClassName?: string; focus?: string; mode?: "auto" | "fit" | "cover"; blur?: number; eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ratio = useImageRatio(src);
  const [box, setBox] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => { const r = el.getBoundingClientRect(); if (r.width && r.height) setBox(r.width / r.height); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const contain = shouldContain(ratio, box, mode);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      {contain && <img src={src} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover scale-110 opacity-85" style={{ filter: blur > 0 ? `blur(${blur}px)` : undefined }} />}
      <img src={src} alt="" loading={eager ? "eager" : undefined} className={`absolute inset-0 w-full h-full ${contain ? "object-contain" : "object-cover"} ${imgClassName}`} style={{ objectPosition: focus }} />
    </div>
  );
}
