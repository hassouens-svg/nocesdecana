import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Sequence } from "remotion";
import { C } from "../theme";
import { playfair, inter } from "../fonts";

const Chip: React.FC<{ delay: number; x: number; y: number; rot: number; text: string; color?: string; frameOffset?: number }> = ({ delay, x, y, rot, text, color = "#fff5c8" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 140 } });
  const wobble = Math.sin((frame - delay) / 8) * 2;
  return (
    <div style={{
      position: "absolute", left: x, top: y,
      transform: `rotate(${rot + wobble}deg) scale(${s})`,
      transformOrigin: "center",
      background: color, color: C.softBlack, padding: "14px 22px", borderRadius: 4,
      fontFamily: inter, fontSize: 20, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.15)",
      opacity: s,
    }}>{text}</div>
  );
};

export const Scene2Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleIn = spring({ frame: frame - 5, fps, config: { damping: 20 } });
  // Red overlay pulses
  const shake = Math.sin(frame / 3) * (frame > 30 && frame < 180 ? 2 : 0);

  // Fade to red-tinged near end
  const tintOut = interpolate(frame, [220, 270], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(135deg, ${C.ivoryDeep} 0%, #E8DFC9 100%)`,
    }}>
      {/* Grid faint */}
      <AbsoluteFill style={{
        backgroundImage: `repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0 1px, transparent 1px 60px), repeating-linear-gradient(90deg, rgba(0,0,0,0.03) 0 1px, transparent 1px 60px)`,
      }} />

      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", paddingTop: 90 }}>
        <div style={{
          fontFamily: playfair, fontSize: 68, color: C.softBlack,
          opacity: titleIn, transform: `translateX(${shake}px)`,
          textAlign: "center", lineHeight: 1.1,
        }}>
          Le mariage… <span style={{ fontStyle: "italic", color: C.red }}>ce casse-tête</span>
        </div>
        <div style={{
          fontFamily: inter, fontSize: 22, color: C.softBlack, opacity: titleIn * 0.6,
          marginTop: 18, letterSpacing: 4, textTransform: "uppercase",
        }}>8 outils différents · 0 sérénité</div>
      </AbsoluteFill>

      {/* Chaotic chips */}
      <Chip delay={30} x={140} y={340} rot={-6} text="📋 Liste invités × Excel" />
      <Chip delay={40} x={1250} y={310} rot={5} text="💰 Budget dans le rouge" color="#f5c9c1" />
      <Chip delay={55} x={220} y={520} rot={4} text="📞 Prestataires éparpillés" />
      <Chip delay={68} x={1180} y={520} rot={-4} text="🪑 Plan de table ??" />
      <Chip delay={82} x={340} y={720} rot={-8} text="📝 Post-it partout" />
      <Chip delay={95} x={1080} y={730} rot={7} text="😰 Oubli d'un invité" color="#f5c9c1" />
      <Chip delay={110} x={680} y={870} rot={-2} text="⏰ Retard sur le planning" />

      {/* Center exhausted couple emoji-ish frame */}
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <div style={{
          fontSize: 180, opacity: interpolate(frame, [80, 130], [0, 0.9], { extrapolateRight: "clamp" }),
          transform: `translateY(${interpolate(frame, [80, 130], [30, 0], { extrapolateRight: "clamp" })}px) rotate(${shake / 2}deg)`,
          filter: "grayscale(0.2)",
        }}>😵‍💫</div>
      </AbsoluteFill>

      {/* Tint out */}
      <AbsoluteFill style={{ background: C.ivory, opacity: tintOut }} />
    </AbsoluteFill>
  );
};
