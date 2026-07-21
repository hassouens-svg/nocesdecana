import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Sequence } from "remotion";
import { C } from "../theme";
import { playfair, playfairIt, inter } from "../fonts";

const BENEFITS = [
  { icon: "✉️", title: "Invitation magazine", desc: "Page publique digne d'un magazine" },
  { icon: "✅", title: "RSVP automatique", desc: "Confirmations élégantes en ligne" },
  { icon: "🪑", title: "Plan de table 3D", desc: "Interactif, en 2D & 3D" },
  { icon: "💶", title: "Budget & épargne", desc: "Suivi et plan d'épargne intelligent" },
  { icon: "📸", title: "Galerie IA", desc: "Souvenirs partagés & triés" },
  { icon: "🌍", title: "Mode traditionnel", desc: "Rideau en pagne africain inclus" },
  { icon: "⏰", title: "Jour J minuté", desc: "Déroulé exporté & partagé" },
  { icon: "🎁", title: "Cadeaux & cagnotte", desc: "Liste et don en un clic" },
];

const Card: React.FC<{ i: number; b: typeof BENEFITS[number] }> = ({ i, b }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const delay = 8 + i * 14;
  const s = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 180 } });
  const shine = interpolate((frame - delay) % 120, [0, 30, 60, 120], [0, 0.4, 0, 0]);
  return (
    <div style={{
      background: "#fff", borderRadius: 18, padding: 32,
      border: `1px solid ${C.goldLight}`,
      boxShadow: `0 20px 40px -20px rgba(184,147,90,0.35)`,
      opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.9 + s * 0.1})`,
      display: "flex", flexDirection: "column", gap: 12, position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        background: `linear-gradient(120deg, transparent 30%, rgba(228,211,163,${shine}) 50%, transparent 70%)`,
        pointerEvents: "none",
      }} />
      <div style={{
        width: 60, height: 60, borderRadius: "50%",
        background: `linear-gradient(135deg, ${C.goldLight}, ${C.gold})`,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30,
      }}>{b.icon}</div>
      <div style={{ fontFamily: playfair, fontSize: 26, color: C.softBlack, fontWeight: 700 }}>{b.title}</div>
      <div style={{ fontFamily: inter, fontSize: 16, color: C.softBlack, opacity: 0.6, lineHeight: 1.5 }}>{b.desc}</div>
    </div>
  );
};

export const Scene4Benefits: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleIn = spring({ frame, fps, config: { damping: 20 } });

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(180deg, ${C.ivory} 0%, ${C.ivoryDeep} 100%)`,
      padding: "70px 100px",
    }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 40 }}>
        <div style={{ fontFamily: inter, fontSize: 14, color: C.goldDeep, letterSpacing: 8, textTransform: "uppercase", opacity: titleIn }}>
          Tout ce dont vous avez besoin
        </div>
        <div style={{ width: 60, height: 1, background: C.gold, margin: "16px 0" }} />
        <div style={{
          fontFamily: playfair, fontSize: 64, color: C.softBlack, textAlign: "center",
          opacity: titleIn, transform: `translateY(${(1 - titleIn) * 20}px)`,
        }}>
          Une plateforme, <span style={{ fontFamily: "serif", fontStyle: "italic", color: C.goldDeep }}>tout compris</span>
        </div>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, flex: 1,
      }}>
        {BENEFITS.map((b, i) => <Card key={b.title} i={i} b={b} />)}
      </div>
    </AbsoluteFill>
  );
};
