import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { C } from "../theme";
import { playfair, playfairIt, inter, italiana } from "../fonts";

// Phone mockup: shows Noces de Cana dashboard
const Phone: React.FC<{ progress: number }> = ({ progress }) => {
  return (
    <div style={{
      width: 420, height: 850, background: C.black, borderRadius: 60, padding: 14,
      boxShadow: `0 40px 100px rgba(0,0,0,0.35), 0 0 0 2px ${C.goldDeep}`,
      transform: `perspective(1400px) rotateY(${(1 - progress) * -18}deg)`,
    }}>
      <div style={{ width: "100%", height: "100%", background: C.ivory, borderRadius: 48, padding: 30, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontFamily: inter, fontSize: 14, color: C.softBlack, opacity: 0.6, letterSpacing: 2 }}>NOCES DE CANA</div>
        <div style={{ fontFamily: playfairIt, fontSize: 34, color: C.softBlack, fontStyle: "italic" }}>Ariel & Daphline</div>
        <div style={{ fontFamily: inter, fontSize: 13, color: C.goldDeep, letterSpacing: 3 }}>1 AOÛT 2026</div>
        <div style={{ marginTop: 12, background: `linear-gradient(135deg, ${C.ivoryDeep}, ${C.goldLight})`, borderRadius: 16, padding: 20, textAlign: "center" }}>
          <div style={{ fontFamily: inter, fontSize: 11, letterSpacing: 3, color: C.softBlack, opacity: 0.7 }}>JOUR J DANS</div>
          <div style={{ fontFamily: playfair, fontSize: 36, color: C.softBlack, fontWeight: 700, marginTop: 6, whiteSpace: "nowrap" }}>
            329 : 21 : 09 : 28
          </div>
          <div style={{ fontFamily: inter, fontSize: 11, color: C.softBlack, opacity: 0.6, marginTop: 4, letterSpacing: 2 }}>JOURS · H · MIN · SEC</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 8 }}>
          {[["Invités","♥"],["Plan","◆"],["Budget","€"],["Tâches","✓"],["Menu","❋"],["Galerie","✦"]].map(([t, ic], i) => (
            <div key={t} style={{
              background: i % 2 === 0 ? C.ivoryDeep : "#fff", borderRadius: 12, padding: "18px 8px",
              textAlign: "center", fontFamily: inter, fontSize: 13, color: C.softBlack,
              border: `1px solid ${C.goldLight}`,
            }}>
              <div style={{ fontSize: 24, marginBottom: 4, color: C.goldDeep }}>{ic}</div>
              {t}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const Scene3Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sweep = interpolate(frame, [0, 40], [-100, 130]);
  const phone = spring({ frame: frame - 20, fps, config: { damping: 18 } });
  const titleIn = spring({ frame: frame - 60, fps, config: { damping: 20 } });
  const subIn = spring({ frame: frame - 85, fps, config: { damping: 22 } });
  const revealed = interpolate(frame, [20, 60], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(135deg, ${C.ivory} 0%, ${C.ivoryDeep} 100%)`,
    }}>
      {/* Gold sweep */}
      <div style={{
        position: "absolute", top: 0, left: `${sweep}%`, width: "80%", height: "100%",
        background: `linear-gradient(90deg, transparent, ${C.goldLight}, ${C.gold}, transparent)`,
        opacity: 0.6, transform: "skewX(-12deg)", filter: "blur(20px)",
      }} />

      <AbsoluteFill style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120, paddingLeft: 100 }}>
        {/* Text side */}
        <div style={{ maxWidth: 640, opacity: titleIn }}>
          <div style={{ fontFamily: inter, fontSize: 16, color: C.goldDeep, letterSpacing: 8, textTransform: "uppercase" }}>La solution</div>
          <div style={{ width: 60, height: 1, background: C.gold, margin: "20px 0" }} />
          <div style={{ fontFamily: playfair, fontSize: 92, color: C.softBlack, lineHeight: 1, fontWeight: 400 }}>
            Noces de<br />
            <span style={{ fontFamily: italiana, color: C.goldDeep, fontStyle: "italic" }}>Cana.</span>
          </div>
          <div style={{ fontFamily: playfairIt, fontSize: 28, color: C.softBlack, opacity: subIn * 0.85, marginTop: 24, fontStyle: "italic" }}>
            Tout votre mariage,<br />en un seul endroit.
          </div>
        </div>
        {/* Phone */}
        <div style={{ transform: `translateY(${(1 - phone) * 60}px) scale(${0.7 + phone * 0.3})`, opacity: phone }}>
          <Phone progress={revealed} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
