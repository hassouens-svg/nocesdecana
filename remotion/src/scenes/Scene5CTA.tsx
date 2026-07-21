import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { C } from "../theme";
import { playfair, playfairIt, inter, italiana } from "../fonts";

export const Scene5CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const zoomIn = spring({ frame, fps, config: { damping: 25 } });
  const logoIn = spring({ frame: frame - 20, fps, config: { damping: 22 } });
  const urlIn = spring({ frame: frame - 60, fps, config: { damping: 22 } });
  const ctaIn = spring({ frame: frame - 90, fps, config: { damping: 20 } });

  // Falling petals
  const petals = Array.from({ length: 25 }).map((_, i) => {
    const r = (n: number) => { const x = Math.sin(i * 91 + n * 17) * 10000; return x - Math.floor(x); };
    const startX = r(1) * 1920;
    const speed = 0.6 + r(2) * 0.8;
    const y = ((frame * speed * 4) + r(3) * 1080) % 1200 - 100;
    const rot = frame * (r(4) - 0.5) * 3 + i * 30;
    const sway = Math.sin((frame + i * 20) / 30) * 30;
    return { x: startX + sway, y, rot, size: 10 + r(5) * 14, opacity: 0.4 + r(6) * 0.5 };
  });

  return (
    <AbsoluteFill style={{
      background: `radial-gradient(circle at 50% 50%, ${C.softBlack} 0%, ${C.black} 100%)`,
    }}>
      {/* Petals */}
      {petals.map((p, i) => (
        <div key={i} style={{
          position: "absolute", left: p.x, top: p.y, width: p.size, height: p.size * 1.4,
          background: `linear-gradient(180deg, ${C.goldLight}, ${C.goldDeep})`,
          borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
          transform: `rotate(${p.rot}deg)`, opacity: p.opacity, boxShadow: `0 0 8px ${C.gold}`,
        }} />
      ))}

      <AbsoluteFill style={{
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        transform: `scale(${0.9 + zoomIn * 0.1})`,
      }}>
        {/* Logo rings */}
        <div style={{ opacity: logoIn, transform: `translateY(${(1 - logoIn) * 30}px)` }}>
          <svg width="180" height="120" viewBox="0 0 180 120">
            <defs>
              <linearGradient id="cta-g" x1="0" x2="1">
                <stop offset="0" stopColor={C.goldLight} />
                <stop offset="1" stopColor={C.goldDeep} />
              </linearGradient>
            </defs>
            <circle cx="65" cy="60" r="48" fill="none" stroke="url(#cta-g)" strokeWidth="4" />
            <circle cx="115" cy="60" r="48" fill="none" stroke="url(#cta-g)" strokeWidth="4" />
          </svg>
        </div>

        <div style={{
          fontFamily: italiana, fontSize: 96, color: C.ivory, marginTop: -10, opacity: logoIn,
          transform: `translateY(${(1 - logoIn) * 30}px)`, letterSpacing: 2,
        }}>
          Noces de <span style={{ color: C.gold }}>Cana</span>
        </div>
        <div style={{ width: 100, height: 1, background: C.gold, margin: "24px 0", opacity: logoIn }} />

        <div style={{
          fontFamily: playfairIt, fontSize: 40, color: C.ivory, opacity: urlIn * 0.9,
          transform: `translateY(${(1 - urlIn) * 20}px)`, fontStyle: "italic",
        }}>
          Créez votre mariage, <span style={{ color: C.gold }}>magnifiquement.</span>
        </div>

        <div style={{
          marginTop: 50, opacity: ctaIn, transform: `translateY(${(1 - ctaIn) * 20}px)`,
          display: "flex", flexDirection: "column", alignItems: "center", gap: 18,
        }}>
          <div style={{
            padding: "22px 60px",
            background: `linear-gradient(135deg, ${C.goldLight}, ${C.goldDeep})`,
            color: C.softBlack, fontFamily: inter, fontSize: 20, letterSpacing: 6,
            textTransform: "uppercase", fontWeight: 500, borderRadius: 4,
            boxShadow: `0 20px 60px rgba(201,169,97,0.5)`,
          }}>
            nocesdecana.app
          </div>
          <div style={{ fontFamily: inter, fontSize: 15, color: C.goldLight, letterSpacing: 4, textTransform: "uppercase", opacity: 0.75 }}>
            ✦ Essai démo gratuit — 5 min ✦
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
