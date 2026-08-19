import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Img, staticFile } from "remotion";
import { C } from "../theme";
import { inter, playfair, italiana } from "../fonts";

/* ---------- helpers ---------- */
export const useIn = (delay = 0, damping = 18, stiffness = 140) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness } });
};

export const Drift: React.FC<{ amp?: number; speed?: number; children: React.ReactNode }> = ({
  amp = 8,
  speed = 0.02,
  children,
}) => {
  const frame = useCurrentFrame();
  return <div style={{ transform: `translateY(${Math.sin(frame * speed) * amp}px)` }}>{children}</div>;
};

/* Warm ivory backdrop with soft gold diagonals */
export const IvoryBg: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 300], [0, -80]);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: `linear-gradient(160deg, #FFFDF7 0%, ${C.ivory} 45%, ${C.ivoryDeep} 100%)` }}>
      <div style={{
        position: "absolute", inset: -200, transform: `translateX(${x}px) rotate(-12deg)`,
        background: `repeating-linear-gradient(90deg, rgba(201,169,97,0.00) 0px, rgba(201,169,97,0.10) 120px, rgba(201,169,97,0.00) 280px)`,
      }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 15% 10%, rgba(228,211,163,0.55), transparent 55%), radial-gradient(circle at 90% 95%, rgba(201,169,97,0.35), transparent 60%)` }} />
      {children}
    </div>
  );
};

export const DarkBg: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: `radial-gradient(circle at 50% 40%, #241f18 0%, #0F0D0A 70%)` }}>
      <div style={{
        position: "absolute", inset: 0, opacity: 0.5,
        background: `radial-gradient(circle at ${50 + Math.sin(frame * 0.01) * 12}% 50%, rgba(201,169,97,0.18), transparent 45%)`,
      }} />
      {children}
    </div>
  );
};

/* Gold caption chip like the reference film */
export const Caption: React.FC<{
  pre?: string; strong?: string; post?: string; delay?: number; icon?: string;
  size?: number; dark?: boolean; style?: React.CSSProperties;
}> = ({ pre, strong, post, delay = 0, icon, size = 34, dark = false, style }) => {
  const s = useIn(delay, 20, 160);
  const w = interpolate(s, [0, 1], [0, 1]);
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 14, opacity: s,
      transform: `translateY(${(1 - s) * 14}px)`, ...style,
    }}>
      {icon ? (
        <span style={{
          width: size + 16, height: size + 16, borderRadius: 8, display: "grid", placeItems: "center",
          background: `linear-gradient(140deg, ${C.goldLight}, ${C.goldDeep})`, color: "#fff", fontSize: size * 0.6,
          boxShadow: "0 10px 24px -12px rgba(184,147,90,.8)",
        }}>{icon}</span>
      ) : null}
      <span style={{ fontFamily: italiana, fontSize: size, color: dark ? C.ivory : C.softBlack, letterSpacing: 0.5 }}>
        {pre}
        {strong ? (
          <span style={{
            fontFamily: inter, fontWeight: 700, fontSize: size * 0.78, color: "#fff", marginLeft: 8,
            background: `linear-gradient(120deg, ${C.goldDeep}, ${C.gold})`, padding: "4px 12px", borderRadius: 4,
            display: "inline-block", clipPath: `inset(0 ${(1 - w) * 100}% 0 0)`,
          }}>{strong}</span>
        ) : null}
        {post ? <span style={{ marginLeft: 8 }}>{post}</span> : null}
      </span>
    </div>
  );
};

/* Device frames */
export const Phone: React.FC<{ children: React.ReactNode; width?: number; style?: React.CSSProperties }> = ({ children, width = 340, style }) => {
  const h = width * 2.05;
  return (
    <div style={{
      width, height: h, borderRadius: width * 0.13, padding: width * 0.028,
      background: "linear-gradient(150deg,#3a3a3a,#111)",
      boxShadow: "0 50px 90px -40px rgba(42,38,32,.65), 0 0 0 1px rgba(255,255,255,.08) inset",
      position: "relative", ...style,
    }}>
      <div style={{ position: "absolute", top: width * 0.055, left: "50%", transform: "translateX(-50%)", width: width * 0.28, height: width * 0.055, borderRadius: 99, background: "#000", zIndex: 3 }} />
      <div style={{ width: "100%", height: "100%", borderRadius: width * 0.105, overflow: "hidden", background: C.ivory, position: "relative" }}>
        {children}
      </div>
    </div>
  );
};

export const Browser: React.FC<{ children: React.ReactNode; width?: number; style?: React.CSSProperties }> = ({ children, width = 1100, style }) => (
  <div style={{
    width, borderRadius: 14, overflow: "hidden", background: "#fff",
    boxShadow: "0 60px 120px -50px rgba(42,38,32,.6), 0 0 0 1px rgba(201,169,97,.35)", ...style,
  }}>
    <div style={{ height: 34, background: "#F3EDE1", display: "flex", alignItems: "center", gap: 7, padding: "0 14px" }}>
      {["#E4C08A", "#D9C7A5", "#CBBEA6"].map((c) => (
        <span key={c} style={{ width: 9, height: 9, borderRadius: 99, background: c }} />
      ))}
      <span style={{ marginLeft: 16, fontFamily: inter, fontSize: 11, color: "#8b7f6b", letterSpacing: 1 }}>nocesdecana.app</span>
    </div>
    <div style={{ position: "relative", overflow: "hidden" }}>{children}</div>
  </div>
);

/* Screenshot with slow ken-burns pan */
export const Shot: React.FC<{ src: string; height: number; from?: number; to?: number; scale?: number }> = ({ src, height, from = 0, to = -260, scale = 1.02 }) => {
  const frame = useCurrentFrame();
  const y = interpolate(frame, [0, 150], [from, to], { extrapolateRight: "clamp" });
  return (
    <div style={{ height, overflow: "hidden", position: "relative" }}>
      <Img src={staticFile(src)} style={{ width: "100%", display: "block", transform: `translateY(${y}px) scale(${scale})` }} />
    </div>
  );
};

export const Sparkles: React.FC<{ count?: number; seed?: number; color?: string }> = ({ count = 26, seed = 3, color = C.goldLight }) => {
  const frame = useCurrentFrame();
  const rnd = (n: number) => {
    const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {new Array(count).fill(0).map((_, i) => {
        const bx = rnd(i) * 1920;
        const by = rnd(i + 50) * 1080;
        const sp = 0.4 + rnd(i + 90);
        const size = 2 + rnd(i + 130) * 5;
        const o = 0.25 + 0.6 * Math.abs(Math.sin(frame * 0.03 * sp + i));
        return (
          <span key={i} style={{
            position: "absolute", left: bx, top: by - ((frame * sp) % 1200), width: size, height: size,
            borderRadius: 99, background: color, opacity: o, boxShadow: `0 0 ${size * 3}px ${color}`,
          }} />
        );
      })}
    </div>
  );
};

export const Rings: React.FC<{ size?: number; delay?: number; color?: string }> = ({ size = 150, delay = 0, color = C.gold }) => {
  const frame = useCurrentFrame();
  const d = interpolate(frame - delay, [0, 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const r = size / 2;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size * 1.75} height={size * 1.2} viewBox={`0 0 ${size * 1.75} ${size * 1.2}`}>
      <defs>
        <linearGradient id="ringg" x1="0" x2="1">
          <stop offset="0" stopColor={C.goldLight} />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
      </defs>
      {[size * 0.62, size * 1.13].map((cx, i) => (
        <circle key={i} cx={cx} cy={size * 0.6} r={r * 0.78} fill="none" stroke="url(#ringg)" strokeWidth={size * 0.045}
          strokeDasharray={circ} strokeDashoffset={circ * (1 - d)} strokeLinecap="round" />
      ))}
    </svg>
  );
};

export const Logo: React.FC<{ width?: number; delay?: number }> = ({ width = 620, delay = 0 }) => {
  const s = useIn(delay, 200, 90);
  return (
    <div style={{ opacity: s, transform: `scale(${0.94 + s * 0.06})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Img src={staticFile("img/logo-noces-de-cana.png")} style={{ width, filter: "drop-shadow(0 16px 30px rgba(184,147,90,.35))" }} />
    </div>
  );
};

export const Eyebrow: React.FC<{ children: React.ReactNode; delay?: number; dark?: boolean }> = ({ children, delay = 0, dark }) => {
  const s = useIn(delay, 200, 90);
  return (
    <div style={{
      fontFamily: inter, fontSize: 15, letterSpacing: 8, textTransform: "uppercase",
      color: dark ? C.goldLight : C.goldDeep, opacity: s * 0.95, transform: `translateY(${(1 - s) * 10}px)`,
    }}>{children}</div>
  );
};

export const Title: React.FC<{ children: React.ReactNode; delay?: number; size?: number; dark?: boolean; style?: React.CSSProperties }> = ({ children, delay = 0, size = 78, dark, style }) => {
  const s = useIn(delay, 22, 130);
  return (
    <div style={{
      fontFamily: playfair, fontSize: size, lineHeight: 1.08, color: dark ? C.ivory : C.softBlack,
      opacity: s, transform: `translateY(${(1 - s) * 26}px)`, filter: `blur(${(1 - s) * 6}px)`, ...style,
    }}>{children}</div>
  );
};
