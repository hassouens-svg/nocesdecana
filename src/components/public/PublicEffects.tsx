import { useMemo } from "react";

type Props = {
  hearts?: boolean;
  petals?: boolean;
  confetti?: boolean;
  photos?: string[];           // urls
  photosEnabled?: boolean;
  primaryColor?: string;
};

/**
 * Decorative overlay that floats over the public wedding page:
 * - Falling hearts (♥) gently rising and drifting
 * - Falling rose petals
 * - Confetti dots
 * - Sliding photo carousel (auto-scroll) along the bottom edge
 * Pointer-events disabled so the page underneath stays interactive,
 * except for the photo strip itself.
 */
export function PublicEffects({
  hearts, petals, confetti,
  photos = [], photosEnabled,
  primaryColor = "#C9A96E",
}: Props) {
  // Build random particle layouts once per mount.
  const heartParticles = useMemo(() => makeParticles(14), []);
  const petalParticles = useMemo(() => makeParticles(18), []);
  const confettiParticles = useMemo(() => makeParticles(28), []);

  const hasPhotos = photosEnabled && photos.length > 0;

  return (
    <>
      <style>{EFFECTS_CSS}</style>

      {hearts && (
        <div className="pe-layer" aria-hidden>
          {heartParticles.map((p, i) => (
            <span
              key={`h${i}`}
              className="pe-heart"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                fontSize: `${p.size}px`,
                color: primaryColor,
                opacity: p.opacity,
              }}
            >
              ♥
            </span>
          ))}
        </div>
      )}

      {petals && (
        <div className="pe-layer" aria-hidden>
          {petalParticles.map((p, i) => (
            <span
              key={`p${i}`}
              className="pe-petal"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                width: `${p.size}px`,
                height: `${p.size * 0.6}px`,
                background: `radial-gradient(ellipse at 30% 30%, ${primaryColor}, ${primaryColor}55)`,
                opacity: p.opacity,
              }}
            />
          ))}
        </div>
      )}

      {confetti && (
        <div className="pe-layer" aria-hidden>
          {confettiParticles.map((p, i) => (
            <span
              key={`c${i}`}
              className="pe-confetti"
              style={{
                left: `${p.left}%`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                width: `${p.size * 0.4}px`,
                height: `${p.size * 0.8}px`,
                backgroundColor: pickConfettiColor(i, primaryColor),
                opacity: p.opacity,
              }}
            />
          ))}
        </div>
      )}

      {hasPhotos && (
        <div className="pe-strip-wrapper" aria-label="Photos du couple">
          <div className="pe-strip-fade-l" />
          <div className="pe-strip-fade-r" />
          <div className="pe-strip">
            {[...photos, ...photos].map((src, i) => (
              <div className="pe-strip-item" key={i}>
                <img src={src} alt="" loading="lazy" />
                <span
                  className="pe-strip-heart"
                  style={{ color: primaryColor }}
                >♥</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function makeParticles(n: number) {
  const arr: { left: number; duration: number; delay: number; size: number; opacity: number }[] = [];
  for (let i = 0; i < n; i++) {
    // Keep particles near the left/right edges so they never obscure centered text on mobile
    const onLeft = i % 2 === 0;
    arr.push({
      left: onLeft ? Math.random() * 12 : 88 + Math.random() * 12,
      duration: 8 + Math.random() * 14,
      delay: -Math.random() * 20,
      size: 10 + Math.random() * 16,
      opacity: 0.2 + Math.random() * 0.28,
    });
  }
  return arr;
}

function pickConfettiColor(i: number, primary: string) {
  const palette = [primary, "#F5E6C8", "#E8C4C0", "#C97D60", "#D4AF37"];
  return palette[i % palette.length];
}

const EFFECTS_CSS = `
.pe-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 40; }
.pe-heart, .pe-petal, .pe-confetti {
  position: absolute; bottom: -40px; will-change: transform, opacity;
  animation-name: pe-rise; animation-timing-function: linear; animation-iteration-count: infinite;
}
.pe-petal { border-radius: 60% 40% 60% 40% / 50% 30% 70% 50%; transform-origin: center; animation-name: pe-fall; top: -40px; bottom: auto; }
.pe-confetti { top: -40px; bottom: auto; border-radius: 1px; animation-name: pe-fall; }
@keyframes pe-rise {
  0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
  10%  { opacity: 1; }
  100% { transform: translate3d(40px, -110vh, 0) rotate(15deg); opacity: 0; }
}
@keyframes pe-fall {
  0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
  10%  { opacity: 1; }
  100% { transform: translate3d(60px, 110vh, 0) rotate(360deg); opacity: 0; }
}

/* Sliding photo strip */
.pe-strip-wrapper {
  position: fixed; left: 0; right: 0; bottom: 16px; height: 96px;
  pointer-events: none; z-index: 30; overflow: hidden;
}
.pe-strip { display: flex; gap: 12px; padding: 0 12px; width: max-content;
  animation: pe-strip-scroll 40s linear infinite; pointer-events: auto;
}
@keyframes pe-strip-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.pe-strip-item { position: relative; width: 140px; height: 88px; flex-shrink: 0;
  border-radius: 6px; overflow: hidden;
  box-shadow: 0 6px 20px rgba(0,0,0,0.25), 0 0 0 3px rgba(255,255,255,0.85);
  transform: rotate(var(--r, -2deg));
}
.pe-strip-item:nth-child(2n) { --r: 2deg; }
.pe-strip-item:nth-child(3n) { --r: -3deg; }
.pe-strip-item img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pe-strip-heart { position: absolute; top: 4px; right: 6px; font-size: 18px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.4); animation: pe-pulse 1.6s ease-in-out infinite; }
@keyframes pe-pulse { 0%,100%{transform:scale(1);} 50%{transform:scale(1.2);} }
.pe-strip-fade-l, .pe-strip-fade-r {
  position: absolute; top: 0; bottom: 0; width: 60px; z-index: 1; pointer-events: none;
}
.pe-strip-fade-l { left: 0; background: linear-gradient(to right, rgba(0,0,0,0.0), transparent); }
.pe-strip-fade-r { right: 0; background: linear-gradient(to left, rgba(0,0,0,0.0), transparent); }
@media (prefers-reduced-motion: reduce) {
  .pe-heart, .pe-petal, .pe-confetti, .pe-strip { animation: none !important; }
}
`;
