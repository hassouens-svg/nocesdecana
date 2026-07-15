import { useEffect, useState } from "react";

/**
 * Rideau d'ouverture "pagne wax" qui s'écarte au chargement de la page publique.
 * Deux panneaux se séparent au centre après une courte pause.
 */
export function AfricanCurtain({
  primary = "#B8553A",
  accent = "#D97706",
  style = "wax", // 'wax' | 'kente' | 'silk'
  duration = 1600,
}: {
  primary?: string;
  accent?: string;
  style?: string;
  duration?: number;
}) {
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setOpen(true), 600);
    const t2 = window.setTimeout(() => setGone(true), 600 + duration + 400);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [duration]);

  if (gone) return null;

  const pattern = style === "kente"
    ? kentePattern(primary, accent)
    : style === "silk"
      ? silkPattern(primary, accent)
      : waxPattern(primary, accent);

  const transition = `transform ${duration}ms cubic-bezier(0.7,0,0.3,1), opacity 500ms ease ${duration - 100}ms`;

  return (
    <div
      className="fixed inset-0 z-[9999] pointer-events-none"
      style={{ opacity: open ? 0 : 1, transition: `opacity 400ms ease ${duration + 200}ms` }}
      aria-hidden
    >
      {/* Panneau gauche */}
      <div
        className="absolute inset-y-0 left-0 w-1/2"
        style={{
          background: pattern,
          transform: open ? "translateX(-100%)" : "translateX(0)",
          transition,
          boxShadow: "inset -20px 0 40px -10px rgba(0,0,0,0.35)",
        }}
      />
      {/* Panneau droit */}
      <div
        className="absolute inset-y-0 right-0 w-1/2"
        style={{
          background: pattern,
          transform: open ? "translateX(100%)" : "translateX(0)",
          transition,
          boxShadow: "inset 20px 0 40px -10px rgba(0,0,0,0.35)",
        }}
      />
      {/* Cordon central */}
      <div
        className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px"
        style={{ background: accent, opacity: open ? 0 : 0.6, transition: "opacity 300ms ease" }}
      />
    </div>
  );
}

function waxPattern(p: string, a: string) {
  // Motif wax inspiré des tissus africains : cercles concentriques + losanges.
  const svg = encodeURIComponent(`
<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'>
  <rect width='120' height='120' fill='${p}'/>
  <g fill='none' stroke='${a}' stroke-width='2'>
    <circle cx='60' cy='60' r='42'/>
    <circle cx='60' cy='60' r='30'/>
    <circle cx='60' cy='60' r='18'/>
    <path d='M0 60 L60 0 L120 60 L60 120 Z'/>
  </g>
  <g fill='${a}' opacity='0.35'>
    <circle cx='60' cy='60' r='6'/>
    <circle cx='0' cy='0' r='4'/>
    <circle cx='120' cy='0' r='4'/>
    <circle cx='0' cy='120' r='4'/>
    <circle cx='120' cy='120' r='4'/>
  </g>
</svg>`);
  return `url("data:image/svg+xml;utf8,${svg}") repeat, ${p}`;
}

function kentePattern(p: string, a: string) {
  const svg = encodeURIComponent(`
<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'>
  <rect width='60' height='60' fill='${p}'/>
  <rect x='0' y='0' width='30' height='30' fill='${a}' opacity='0.85'/>
  <rect x='30' y='30' width='30' height='30' fill='${a}' opacity='0.85'/>
  <rect x='10' y='10' width='10' height='10' fill='${p}'/>
  <rect x='40' y='40' width='10' height='10' fill='${p}'/>
  <path d='M0 30 H60 M30 0 V60' stroke='${a}' stroke-width='1' opacity='0.6'/>
</svg>`);
  return `url("data:image/svg+xml;utf8,${svg}") repeat, ${p}`;
}

function silkPattern(p: string, a: string) {
  return `linear-gradient(90deg, ${p} 0%, ${a}55 50%, ${p} 100%)`;
}
