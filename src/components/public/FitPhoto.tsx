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
 * Full-bleed photo that adapts to the uploaded image format:
 * - faces-friendly framing (keeps the upper part of the photo, where heads usually are);
 * - when the photo is much taller than its frame (e.g. a portrait photo on a wide screen),
 *   the whole photo is shown over a soft blurred copy instead of cutting heads off.
 */
export function FitPhoto({ src, imgClassName = "", focus = "50% 30%" }: { src: string; imgClassName?: string; focus?: string }) {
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
  // Image ratio well below the frame ratio => cover would crop more than ~30% of the height.
  const contain = ratio != null && box != null && ratio < box * 0.7;
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      {contain && <img src={src} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-80" />}
      <img src={src} alt="" className={`absolute inset-0 w-full h-full ${contain ? "object-contain" : "object-cover"} ${imgClassName}`} style={{ objectPosition: focus }} />
    </div>
  );
}
