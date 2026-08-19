import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, spring, Sequence } from "remotion";
import { C } from "../theme";
import { inter, playfair, italiana } from "../fonts";
import { Browser, Caption, DarkBg, Drift, Eyebrow, IvoryBg, Logo, Phone, Rings, Shot, Sparkles, Title, useIn } from "../components/Ui";

/* ============ 1. HOOK ============ */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [0, 155], [1.12, 1.24]);
  const veil = interpolate(frame, [0, 25], [1, 0], { extrapolateRight: "clamp" });
  const l1 = useIn(18, 22, 130);
  const l2 = useIn(70, 20, 140);
  const l3 = useIn(100, 20, 150);
  return (
    <AbsoluteFill style={{ background: C.black, overflow: "hidden" }}>
      <Img src={staticFile("img/hero-wedding.jpg")} style={{
        position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
        transform: `scale(${k}) translateX(${interpolate(frame, [0, 155], [0, -30])}px)`, filter: "saturate(1.05)",
      }} />
      <AbsoluteFill style={{ background: "linear-gradient(100deg, rgba(20,17,13,.86) 0%, rgba(20,17,13,.45) 45%, rgba(20,17,13,.15) 100%)" }} />
      <Sparkles count={30} seed={2} />
      <div style={{ position: "absolute", left: 110, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, width: 900 }}>
        <div style={{ opacity: l1, transform: `translateY(${(1 - l1) * 20}px)` }}><Rings size={140} delay={10} /></div>
        <div style={{ fontFamily: italiana, fontSize: 74, color: C.ivory, opacity: l1, transform: `translateY(${(1 - l1) * 24}px)` }}>
          Vous préparez <span style={{ color: C.goldLight }}>votre mariage&nbsp;?</span>
        </div>
        <Title delay={70} size={104} dark style={{ fontStyle: "italic", color: C.ivory }}>Votre plus beau jour</Title>
        <div style={{
          alignSelf: "flex-start", background: `linear-gradient(120deg,${C.goldDeep},${C.gold})`, color: "#fff",
          fontFamily: playfair, fontSize: 74, padding: "6px 30px", borderRadius: 6,
          clipPath: `inset(0 ${(1 - l3) * 100}% 0 0)`, boxShadow: "0 24px 50px -24px rgba(184,147,90,.9)",
        }}>sans stress.</div>
      </div>
      <AbsoluteFill style={{ background: C.ivory, opacity: veil }} />
    </AbsoluteFill>
  );
};

/* ============ 2. CHAOS ============ */
const ChaosChip: React.FC<{ label: string; strong: string; x: number; y: number; delay: number; rot: number }> = ({ label, strong, x, y, delay, rot }) => {
  const frame = useCurrentFrame();
  const s = useIn(delay, 16, 150);
  const out = interpolate(frame, [delay + 86, delay + 104], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{
      position: "absolute", left: x, top: y, opacity: s * out,
      transform: `translateY(${(1 - s) * 30}px) rotate(${rot}deg) scale(${0.9 + s * 0.1})`,
    }}>
      <span style={{ fontFamily: italiana, fontSize: 46, color: C.ivory }}>{label} </span>
      <span style={{
        fontFamily: inter, fontWeight: 700, fontSize: 32, color: "#fff", padding: "5px 14px", borderRadius: 4,
        background: `linear-gradient(120deg,${C.goldDeep},${C.gold})`,
      }}>{strong}</span>
    </div>
  );
};

export const Chaos: React.FC = () => {
  const frame = useCurrentFrame();
  const q = useIn(178, 20, 140);
  const photo = interpolate(frame, [170, 210], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <DarkBg />
      <Sparkles count={34} seed={5} color={C.gold} />
      <ChaosChip label="Listes d'invités" strong="interminables" x={180} y={200} delay={6} rot={-2} />
      <ChaosChip label="Le plan de table," strong="casse-tête" x={520} y={400} delay={34} rot={1.5} />
      <ChaosChip label="Un budget qui" strong="dérape" x={230} y={620} delay={62} rot={-1} />
      <ChaosChip label="Des prestataires à" strong="relancer" x={760} y={760} delay={90} rot={2} />
      <ChaosChip label="Des tâches" strong="oubliées" x={1100} y={280} delay={118} rot={-2} />

      {/* zoom on the doubt */}
      <AbsoluteFill style={{ opacity: photo }}>
        <Img src={staticFile("img/premium-candlelight.jpg")} style={{
          position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.5,
          transform: `scale(${interpolate(frame, [170, 245], [1.15, 1.28])})`, filter: "grayscale(.35)",
        }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(15,13,10,.8), rgba(15,13,10,.55))" }} />
      </AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22, opacity: q }}>
        <div style={{ fontFamily: italiana, fontSize: 40, color: C.goldLight, letterSpacing: 2 }}>Une question revient sans cesse&nbsp;:</div>
        <div style={{
          fontFamily: playfair, fontSize: 84, color: "#fff", background: `linear-gradient(120deg,${C.goldDeep},${C.gold})`,
          padding: "10px 34px", borderRadius: 6, transform: `scale(${0.94 + q * 0.06})`,
          clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`,
        }}>« Et si j'oubliais quelque chose ? »</div>
      </div>
    </AbsoluteFill>
  );
};

/* ============ 3. LOGO ============ */
export const LogoReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const wipe = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });
  const line = useIn(40, 200, 90);
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Sparkles count={20} seed={9} color={C.gold} />
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
        <div style={{ clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>
          <Logo width={620} delay={0} />
        </div>
        <div style={{ width: 320 * line, height: 1, background: C.gold }} />
        <div style={{ fontFamily: inter, fontSize: 17, letterSpacing: 9, color: C.goldDeep, textTransform: "uppercase", opacity: line }}>
          La plateforme de votre mariage
        </div>
      </AbsoluteFill>
      <Img src={staticFile("img/premium-floral-corner.png")} style={{ position: "absolute", right: -60, bottom: -80, width: 620, opacity: 0.5 }} />
    </AbsoluteFill>
  );
};

/* ============ 4. PRODUCT (site réel) ============ */
export const Product: React.FC = () => {
  const frame = useCurrentFrame();
  const s = useIn(6, 200, 80);
  const rot = interpolate(frame, [0, 150], [7, -3]);
  return (
    <AbsoluteFill>
      <IvoryBg />
      <div style={{ position: "absolute", left: 90, top: 0, bottom: 0, width: 620, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
        <Eyebrow delay={4}>Tout votre mariage, en ligne</Eyebrow>
        <Title delay={10} size={82}>
          Votre mariage,<br />
          <span style={{ fontFamily: italiana, color: C.goldDeep }}>magnifiquement organisé.</span>
        </Title>
        <Caption icon="✦" pre="24 modèles" strong="conçus pour vous" delay={40} size={30} />
        <Caption icon="◈" pre="Site public," strong="RSVP, budget, plan de table" delay={62} size={30} />
      </div>
      <div style={{
        position: "absolute", right: -80, top: 90, opacity: s,
        transform: `perspective(1800px) rotateY(${rot}deg) rotateX(2deg) scale(${0.94 + s * 0.06}) translateY(${(1 - s) * 40}px)`,
      }}>
        <Browser width={1180}>
          <Shot src="shots/desk-prestataires.png" height={640} from={-40} to={-460} />
        </Browser>
      </div>
      <div style={{ position: "absolute", right: 90, bottom: 40, transform: `translateY(${interpolate(frame, [20, 70], [120, 0], { extrapolateRight: "clamp" })}px)` }}>
        <Drift amp={7}>
          <Phone width={250}>
            <Shot src="shots/mob-presta.png" height={512} from={-60} to={-300} />
          </Phone>
        </Drift>
      </div>
    </AbsoluteFill>
  );
};

/* ============ 5. FEATURE BEAT ============ */
export const FeatureBeat: React.FC<{
  screen: React.ReactNode; eyebrow: string; pre: string; strong: string; post?: string; icon: string; flip?: boolean;
}> = ({ screen, eyebrow, pre, strong, post, icon, flip }) => {
  const frame = useCurrentFrame();
  const s = useIn(2, 16, 160);
  const dir = flip ? -1 : 1;
  return (
    <AbsoluteFill>
      <IvoryBg />
      <div style={{
        position: "absolute", left: flip ? undefined : 1080, right: flip ? 1080 : undefined, top: 60,
        opacity: s, transform: `translateX(${(1 - s) * 70 * dir}px) scale(${0.92 + s * 0.08})`,
      }}>
        <Drift amp={6} speed={0.03}>
          <Phone width={430}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 260, height: 533, transformOrigin: "top left", transform: "scale(1.654)" }}>
              {screen}
            </div>
          </Phone>
        </Drift>
      </div>
      <div style={{
        position: "absolute", left: flip ? 1080 : 130, top: 0, bottom: 0, width: 700,
        display: "flex", flexDirection: "column", justifyContent: "center", gap: 22,
      }}>
        <Eyebrow delay={4}>{eyebrow}</Eyebrow>
        <div style={{ width: interpolate(frame, [6, 26], [0, 90], { extrapolateRight: "clamp" }), height: 2, background: C.gold }} />
        <Caption icon={icon} pre={pre} strong={strong} post={post} delay={10} size={46} />
      </div>
    </AbsoluteFill>
  );
};

/* ============ 6. PLATEFORME ============ */
const ICONS = [
  ["✉", "Invitations"], ["♥", "Invités"], ["◆", "Plan de table"], ["€", "Budget"],
  ["❋", "Galerie"], ["☾", "Jour J"], ["⌖", "Prestataires"], ["✦", "Cadeaux"], ["◈", "Documents"], ["✿", "Moodboard"],
];

export const Platform: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const core = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill>
      <DarkBg />
      <Sparkles count={28} seed={11} color={C.gold} />
      {ICONS.map(([ic, label], i) => {
        const a = (i / ICONS.length) * Math.PI * 2 - Math.PI / 2 + frame * 0.004;
        const R = interpolate(spring({ frame: frame - 6 - i * 3, fps, config: { damping: 18 } }), [0, 1], [120, 430]);
        const cx = 960 + Math.cos(a) * R * 1.55;
        const cy = 540 + Math.sin(a) * R * 0.92;
        const s = spring({ frame: frame - 6 - i * 3, fps, config: { damping: 16 } });
        return (
          <div key={label} style={{
            position: "absolute", left: cx - 55, top: cy - 55, width: 110, opacity: s,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 8, transform: `scale(${0.7 + s * 0.3})`,
          }}>
            <span style={{
              width: 74, height: 74, borderRadius: 14, display: "grid", placeItems: "center", fontSize: 32, color: "#fff",
              background: `linear-gradient(140deg,${C.goldLight},${C.goldDeep})`, boxShadow: `0 18px 34px -16px rgba(201,169,97,.9)`,
            }}>{ic}</span>
            <span style={{ fontFamily: inter, fontSize: 12, letterSpacing: 1.6, textTransform: "uppercase", color: C.goldLight }}>{label}</span>
          </div>
        );
      })}
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 1180, textAlign: "center", opacity: core, transform: `scale(${0.9 + core * 0.1})` }}>
          <div style={{ fontFamily: italiana, fontSize: 54, color: C.ivory }}>Le tout depuis</div>
          <div style={{
            fontFamily: playfair, fontSize: 80, lineHeight: 1.08, color: "#fff", background: `linear-gradient(120deg,${C.goldDeep},${C.gold})`,
            padding: "14px 34px 20px", borderRadius: 6, marginTop: 10, whiteSpace: "nowrap",
            clipPath: `inset(0 ${(1 - interpolate(frame, [16, 44], [0, 1], { extrapolateRight: "clamp" })) * 100}% 0 0)`,
          }}>une seule plateforme.</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============ 7. COUPLES ============ */
export const Couples: React.FC = () => {
  const frame = useCurrentFrame();
  const imgs = ["img/hero-wedding.jpg", "img/premium-mediterranean.jpg", "img/premium-candlelight.jpg", "img/premium-floral-arch.jpg"];
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <div style={{ position: "absolute", inset: 0, display: "flex" }}>
        {imgs.map((src, i) => {
          const s = useIn(i * 8, 14, 150);
          return (
            <div key={i} style={{ flex: 1, overflow: "hidden", position: "relative", transform: `translateY(${(1 - s) * (i % 2 ? 120 : -120)}px)`, opacity: s }}>
              <Img src={staticFile(src)} style={{
                width: "100%", height: "100%", objectFit: "cover",
                transform: `scale(${1.06 + frame * 0.0006}) translateY(${interpolate(frame, [0, 88], [0, i % 2 ? -18 : 18])}px)`,
              }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,13,10,.25), rgba(15,13,10,.6))" }} />
            </div>
          );
        })}
      </div>
      <Sparkles count={24} seed={13} />
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Eyebrow delay={20} dark>+ de 20 couples accompagnés</Eyebrow>
          <Title delay={26} size={86} dark style={{ marginTop: 18 }}>
            Votre histoire mérite<br /><span style={{ fontFamily: italiana, color: C.goldLight }}>la sérénité.</span>
          </Title>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============ 8. CTA ============ */
export const CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const s = useIn(4, 200, 80);
  const btn = useIn(40, 14, 150);
  const url = useIn(75, 200, 90);
  const pulse = 1 + Math.sin(frame * 0.09) * 0.015;
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Img src={staticFile("img/premium-floral-corner.png")} style={{ position: "absolute", left: -120, top: -100, width: 640, opacity: 0.45, transform: "scaleX(-1)" }} />
      <Img src={staticFile("img/premium-floral-corner.png")} style={{ position: "absolute", right: -120, bottom: -120, width: 700, opacity: 0.45 }} />
      <div style={{ position: "absolute", right: 120, top: 120, transform: `perspective(1600px) rotateY(-12deg) translateY(${interpolate(frame, [0, 60], [90, 0], { extrapolateRight: "clamp" })}px)`, opacity: s }}>
        <Drift amp={8}>
          <Phone width={330}>
            <Shot src="shots/mob-presta.png" height={676} from={-120} to={-420} />
          </Phone>
        </Drift>
      </div>
      <div style={{ position: "absolute", left: 150, top: 0, bottom: 0, width: 900, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
        <div style={{ opacity: s, transform: `scale(${0.96 + s * 0.04})` }}><Logo width={480} /></div>
        <div style={{
          alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 16, opacity: btn,
          transform: `translateY(${(1 - btn) * 24}px) scale(${pulse})`,
          background: `linear-gradient(120deg,${C.goldDeep},${C.gold})`, borderRadius: 99, padding: "22px 56px",
          boxShadow: "0 30px 60px -26px rgba(184,147,90,.95)",
        }}>
          <span style={{ fontFamily: playfair, fontSize: 54, color: "#fff" }}>Essayez</span>
          <span style={{ fontFamily: inter, fontWeight: 700, fontSize: 48, color: "#fff" }}>gratuitement.</span>
        </div>
        <div style={{ fontFamily: inter, fontSize: 22, color: C.softBlack, opacity: url * 0.85 }}>
          Mode démo immédiat · <span style={{ color: C.goldDeep, fontWeight: 700 }}>explorez toutes les fonctionnalités</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: url }}>
          <span style={{ fontFamily: inter, fontSize: 15, letterSpacing: 3, textTransform: "uppercase", color: "#fff", background: C.goldDeep, padding: "8px 14px", borderRadius: 4 }}>Rendez-vous sur</span>
          <span style={{ fontFamily: playfair, fontSize: 40, color: C.softBlack }}>nocesdecana.app</span>
        </div>
      </div>
      <Sparkles count={18} seed={17} color={C.gold} />
    </AbsoluteFill>
  );
};
