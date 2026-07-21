import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { C } from "../theme";
import { playfair, playfairIt, inter, italiana } from "../fonts";

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Ring draw
  const ringDraw = interpolate(frame, [10, 55], [0, 1], { extrapolateRight: "clamp" });
  const ringScale = spring({ frame: frame - 5, fps, config: { damping: 18 } });

  const line1 = spring({ frame: frame - 55, fps, config: { damping: 20 } });
  const line2 = spring({ frame: frame - 80, fps, config: { damping: 20 } });
  const subtitle = interpolate(frame, [95, 115], [0, 1], { extrapolateRight: "clamp" });

  const bgFade = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  const circ = 2 * Math.PI * 90;

  return (
    <AbsoluteFill style={{
      background: `radial-gradient(circle at 50% 45%, ${C.softBlack} 0%, ${C.black} 70%)`,
      opacity: bgFade,
    }}>
      {/* Twin rings */}
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${ringScale})` }}>
        <svg width="360" height="220" viewBox="0 0 360 220" style={{ marginTop: -180 }}>
          <defs>
            <linearGradient id="g1" x1="0" x2="1">
              <stop offset="0" stopColor={C.goldLight} />
              <stop offset="1" stopColor={C.goldDeep} />
            </linearGradient>
          </defs>
          <circle cx="130" cy="110" r="90" fill="none" stroke="url(#g1)" strokeWidth="5"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - ringDraw)} strokeLinecap="round" />
          <circle cx="230" cy="110" r="90" fill="none" stroke="url(#g1)" strokeWidth="5"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - ringDraw)} strokeLinecap="round" />
        </svg>
      </AbsoluteFill>

      {/* Text */}
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingTop: 140 }}>
        <div style={{
          fontFamily: playfair, color: C.ivory, fontSize: 96, fontWeight: 400, textAlign: "center",
          opacity: line1, transform: `translateY(${(1 - line1) * 30}px)`, letterSpacing: -1,
        }}>
          Votre mariage.
        </div>
        <div style={{
          fontFamily: italiana, color: C.gold, fontSize: 110, textAlign: "center",
          opacity: line2, transform: `translateY(${(1 - line2) * 30}px)`, marginTop: 8, fontStyle: "italic",
        }}>
          Sans le chaos.
        </div>
        <div style={{
          width: 80, height: 1, background: C.gold, marginTop: 40, opacity: subtitle,
        }} />
        <div style={{
          fontFamily: inter, color: C.ivory, opacity: subtitle * 0.7, fontSize: 20, marginTop: 24,
          letterSpacing: 6, textTransform: "uppercase",
        }}>
          Et si tout commençait par la sérénité ?
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
