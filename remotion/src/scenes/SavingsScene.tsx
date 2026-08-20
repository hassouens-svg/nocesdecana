import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { inter, italiana, playfair } from "../fonts";
import { Eyebrow, IvoryBg, Phone, Sparkles, Title, useIn } from "../components/Ui";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const eur = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;

const MONTHS = ["Janv.", "Févr.", "Mars", "Avril", "Mai", "Juin", "Juil.", "Août", "Sept."];

/* ---------- Écran 1 : configuration du plan ---------- */
const ScreenPlan: React.FC = () => {
  const frame = useCurrentFrame();
  const amount = Math.round(interpolate(frame, [26, 92], [0, 350], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) / 10) * 10;
  const months = Math.round(interpolate(frame, [46, 108], [0, 12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const total = amount * 2 * months;
  const slide = clamp((frame - 26) / 66);

  return (
    <div style={{ position: "absolute", inset: 0, background: "#FFFDF7", padding: "26px 22px", fontFamily: inter }}>
      <div style={{ fontSize: 11, letterSpacing: 3, textTransform: "uppercase", color: C.goldDeep }}>Budget · Épargne</div>
      <div style={{ fontFamily: playfair, fontSize: 27, color: C.softBlack, marginTop: 8, lineHeight: 1.15 }}>
        Plan d’épargne
        <br />
        <span style={{ fontFamily: italiana, color: C.goldDeep }}>à deux</span>
      </div>

      {/* participants */}
      <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
        {["Fanny", "Josy"].map((n, i) => {
          const a = useIn(14 + i * 7, 200, 130);
          return (
            <div
              key={n}
              style={{
                flex: 1,
                background: "#fff",
                border: "1px solid rgba(201,169,97,.45)",
                borderRadius: 14,
                padding: "10px 12px",
                opacity: a,
                transform: `translateY(${(1 - a) * 14}px)`,
              }}
            >
              <div style={{ fontSize: 9.5, letterSpacing: 1.6, textTransform: "uppercase", color: "rgba(42,38,32,.45)" }}>
                {i === 0 ? "Mariée" : "Marié"}
              </div>
              <div style={{ fontFamily: playfair, fontSize: 17, color: C.softBlack }}>{n}</div>
            </div>
          );
        })}
      </div>

      {/* montant mensuel */}
      <div style={{ marginTop: 16, background: "#fff", border: "1px solid rgba(42,38,32,.10)", borderRadius: 16, padding: "14px 14px 18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 9.5, letterSpacing: 1.3, textTransform: "uppercase", color: "rgba(42,38,32,.5)", whiteSpace: "nowrap" }}>Par mois / pers.</span>
          <span style={{ fontFamily: playfair, fontSize: 23, color: C.goldDeep, fontWeight: 700, whiteSpace: "nowrap" }}>{eur(amount)}</span>
        </div>
        <div style={{ position: "relative", height: 6, borderRadius: 99, background: "#F1EADB", marginTop: 12 }}>
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${slide * 100}%`, borderRadius: 99, background: `linear-gradient(90deg,${C.gold},${C.goldDeep})` }} />
          <span
            style={{
              position: "absolute",
              left: `${slide * 100}%`,
              top: -6,
              width: 18,
              height: 18,
              marginLeft: -9,
              borderRadius: 99,
              background: "#fff",
              border: `2px solid ${C.goldDeep}`,
              boxShadow: "0 6px 14px -6px rgba(90,70,32,.8)",
            }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
          <span style={{ fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: "rgba(42,38,32,.5)" }}>Durée</span>
          <span style={{ fontFamily: playfair, fontSize: 18, color: C.softBlack }}>{months} mois</span>
        </div>
      </div>

      {/* objectif */}
      <div
        style={{
          marginTop: 16,
          borderRadius: 16,
          padding: "16px 14px",
          background: `linear-gradient(135deg, rgba(201,169,97,.20), rgba(228,211,163,.30))`,
          border: "1px solid rgba(201,169,97,.5)",
        }}
      >
        <div style={{ fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: C.goldDeep }}>À la date du mariage</div>
        <div style={{ fontFamily: playfair, fontSize: 34, color: C.softBlack, fontWeight: 700, marginTop: 4 }}>{eur(total)}</div>
      </div>
    </div>
  );
};

/* ---------- Écran 2 : suivi mensuel qui se coche ---------- */
const ScreenTracking: React.FC = () => {
  const frame = useCurrentFrame();
  const scroll = interpolate(frame, [30, 200], [0, -128], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const checked = Math.floor(clamp((frame - 34) / 128) * 7);
  const collected = checked * 700;

  return (
    <div style={{ position: "absolute", inset: 0, background: "#FFFDF7", fontFamily: inter, overflow: "hidden" }}>
      <div style={{ padding: "24px 20px 12px", background: "#fff", borderBottom: "1px solid rgba(42,38,32,.08)" }}>
        <div style={{ fontSize: 10.5, letterSpacing: 2.6, textTransform: "uppercase", color: C.goldDeep }}>Suivi mensuel</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
          <span style={{ fontFamily: playfair, fontSize: 30, fontWeight: 700, color: C.softBlack }}>{eur(collected)}</span>
          <span style={{ fontSize: 12, color: "rgba(42,38,32,.45)" }}>/ 8 400 €</span>
        </div>
        <div style={{ height: 6, borderRadius: 99, background: "#F1EADB", marginTop: 10 }}>
          <span style={{ display: "block", height: 6, borderRadius: 99, width: `${(collected / 8400) * 100}%`, background: `linear-gradient(90deg,${C.gold},${C.goldDeep})` }} />
        </div>
      </div>

      <div style={{ padding: "10px 16px", transform: `translateY(${scroll}px)` }}>
        {MONTHS.map((m, i) => {
          const on = i < checked;
          const late = i === checked && frame > 150 && frame < 186;
          const pop = on ? clamp((frame - 34 - i * 18) / 8) : 0;
          return (
            <div
              key={m}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                background: "#fff",
                border: `1px solid ${late ? "rgba(176,72,58,.5)" : on ? "rgba(201,169,97,.5)" : "rgba(42,38,32,.08)"}`,
                borderRadius: 14,
                padding: "12px 14px",
                marginBottom: 9,
                position: "relative",
                transform: `scale(${1 + pop * 0.03 - (pop > 0.9 ? 0.03 : 0)})`,
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  display: "grid",
                  placeItems: "center",
                  background: on ? `linear-gradient(140deg,${C.gold},${C.goldDeep})` : "#F6F1E6",
                  color: on ? "#fff" : "rgba(42,38,32,.3)",
                  fontSize: 13,
                }}
              >
                {on ? "✓" : ""}
              </span>
              <span style={{ flex: 1, fontFamily: playfair, fontSize: 16, lineHeight: 1, color: C.softBlack }}>{m}</span>
              <span
                style={{
                  position: "absolute",
                  right: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontFamily: inter,
                  fontSize: late ? 9.5 : 12.5,
                  letterSpacing: late ? 1.2 : 0,
                  textTransform: late ? "uppercase" : "none",
                  color: late ? C.red : on ? C.goldDeep : "rgba(42,38,32,.35)",
                }}
              >
                {late ? "En retard" : "700 €"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Écran 3 : budget mis à jour ---------- */
const ScreenBudgetLive: React.FC = () => {
  const frame = useCurrentFrame();
  const avail = interpolate(frame, [60, 150], [0, 4900], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rows = [
    ["Lieu de réception", 6200],
    ["Traiteur", 4800],
    ["Photographe", 1900],
    ["Fleurs & déco", 1250],
  ] as [string, number][];
  return (
    <div style={{ position: "absolute", inset: 0, background: "#FFFDF7", fontFamily: inter, padding: "24px 18px" }}>
      <div style={{ fontSize: 10.5, letterSpacing: 2.6, textTransform: "uppercase", color: C.goldDeep }}>Budget disponible</div>
      <div style={{ fontFamily: playfair, fontSize: 38, fontWeight: 700, color: C.softBlack, marginTop: 4 }}>{eur(avail)}</div>
      <div style={{ fontSize: 12, color: "rgba(42,38,32,.45)" }}>mis à jour automatiquement</div>
      <div style={{ marginTop: 18 }}>
        {rows.map(([l, v], i) => {
          const a = useIn(30 + i * 9, 200, 130);
          return (
            <div
              key={l}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#fff",
                border: "1px solid rgba(42,38,32,.08)",
                borderRadius: 13,
                padding: "12px 14px",
                marginBottom: 9,
                opacity: a,
                transform: `translateX(${(1 - a) * 22}px)`,
              }}
            >
              <span style={{ fontFamily: playfair, fontSize: 16, color: C.softBlack }}>{l}</span>
              <span style={{ fontSize: 13, color: C.goldDeep }}>{eur(v)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ===================== SCÈNE ÉPARGNE ===================== */
export const VSavings: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.sin(frame * 0.26); // ~104 bpm à 25 fps
  const floatA = Math.sin(frame * 0.045) * 10;
  const floatB = Math.sin(frame * 0.052 + 1.4) * 12;
  const floatC = Math.sin(frame * 0.038 + 2.6) * 9;

  const phones: { screen: React.ReactNode; x: number; y: number; rot: number; w: number; delay: number; z: number; float: number }[] = [
    { screen: <ScreenPlan />, x: 0, y: 0, rot: 0, w: 300, delay: 8, z: 3, float: floatA },
    { screen: <ScreenTracking />, x: -382, y: 44, rot: -8, w: 258, delay: 20, z: 2, float: floatB },
    { screen: <ScreenBudgetLive />, x: 382, y: 52, rot: 8, w: 258, delay: 30, z: 2, float: floatC },
  ];

  return (
    <AbsoluteFill>
      <IvoryBg />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 62%, rgba(201,169,97,${0.14 + (beat + 1) * 0.05}), transparent 58%)`,
        }}
      />
      <Sparkles count={22} />

      <AbsoluteFill style={{ alignItems: "center", paddingTop: 60 }}>
        <Eyebrow delay={2}>Budget & épargne</Eyebrow>
        <Title delay={6} size={62} style={{ marginTop: 12, textAlign: "center", maxWidth: 1400 }}>
          Commencez à économiser avec un{" "}
          <span style={{ fontFamily: italiana, color: C.goldDeep }}>plan d’épargne à deux</span>
        </Title>
      </AbsoluteFill>

      {/* Téléphones animés */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 0, perspective: 1600 }}>
        <div style={{ position: "relative", width: 1560, height: 700 }}>
          {phones.map((p, i) => {
            const a = useIn(p.delay, 16, 120);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 24,
                  zIndex: p.z,
                  transform: `translateX(calc(-50% + ${p.x}px)) translateY(${p.y + p.float + (1 - a) * 120}px) rotate(${
                    p.rot * a
                  }deg) rotateY(${p.rot * -0.9}deg) scale(${0.88 + a * 0.12 + (i === 0 ? beat * 0.006 : 0)})`,
                  opacity: a,
                  filter: i === 0 ? "none" : "saturate(.97)",
                }}
              >
                <Phone width={p.w}>{p.screen}</Phone>
              </div>
            );
          })}

          {/* Badges flottants */}
          {[
            { t: "700 € / mois", x: -672, y: 40, d: 52 },
            { t: "12 mois", x: 690, y: 20, d: 62 },
            { t: "Objectif 8 400 €", x: -650, y: 360, d: 74 },
            { t: "Alerte retard", x: 668, y: 400, d: 86 },
          ].map((b, i) => {
            const a = useIn(b.d, 200, 120);
            return (
              <div
                key={b.t}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: b.y,
                  transform: `translateX(calc(-50% + ${b.x}px)) translateY(${(1 - a) * 24 + Math.sin(frame * 0.05 + i) * 7}px)`,
                  zIndex: 6,
                  opacity: a * 0.98,
                  background: "rgba(255,255,255,.95)",
                  border: "1px solid rgba(201,169,97,.55)",
                  borderRadius: 99,
                  padding: "11px 20px",
                  fontFamily: inter,
                  fontSize: 15,
                  letterSpacing: 1.4,
                  textTransform: "uppercase",
                  color: C.goldDeep,
                  boxShadow: "0 26px 50px -34px rgba(90,70,32,.7)",
                  whiteSpace: "nowrap",
                }}
              >
                {b.t}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
