import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { inter, playfair, italiana } from "../fonts";
import { Caption, Eyebrow, useIn } from "../components/Ui";

const VENDORS = [
  { x: 0.52, y: 0.42, n: "BLG Capture", c: "Photographe", img: "vendors/v1.jpg", star: true },
  { x: 0.28, y: 0.62, n: "Château D'Entre-Deux-Monts", c: "Lieu de réception", img: "vendors/v2.jpg" },
  { x: 0.7, y: 0.28, n: "Grand Nanteux", c: "Lieu", img: "vendors/v3.jpg" },
  { x: 0.18, y: 0.3, n: "Andrés Fluxa", c: "Photographe", img: "vendors/v4.jpg" },
  { x: 0.78, y: 0.6, n: "Franck Georgeon", c: "Vidéaste", img: "vendors/v5.jpg" },
  { x: 0.4, y: 0.75, n: "Ernesto Basch", c: "Photographe", img: "vendors/v6.jpg" },
  { x: 0.62, y: 0.7, n: "Almega Events", c: "DJ & Animation", img: "vendors/v7.jpg" },
  { x: 0.36, y: 0.24, n: "Caro&Co", c: "Wedding Planner", img: "vendors/v8.jpg" },
];

const Pill: React.FC<{ v: typeof VENDORS[number]; delay: number }> = ({ v, delay }) => {
  const frame = useCurrentFrame();
  const s = useIn(delay, 13, 190);
  const float = Math.sin((frame + delay * 3) * 0.045) * 4;
  return (
    <div style={{
      position: "absolute", left: `${v.x * 100}%`, top: `${v.y * 100}%`,
      transform: `translate(-50%,-100%) translateY(${float + (1 - s) * 26}px) scale(${0.6 + s * 0.4})`,
      opacity: Math.min(1, s * 1.4), transformOrigin: "bottom center",
    }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 10, background: "#fff", borderRadius: 99, padding: "7px 18px 7px 7px",
        border: `1.5px solid ${v.star ? C.gold : "rgba(42,38,32,.10)"}`,
        boxShadow: v.star ? `0 16px 34px -14px rgba(201,169,97,.9)` : "0 14px 30px -16px rgba(42,38,32,.5)",
        whiteSpace: "nowrap",
      }}>
        <span style={{ position: "relative", width: 44, height: 44, borderRadius: 99, overflow: "hidden", flexShrink: 0 }}>
          <Img src={staticFile(v.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </span>
        {v.star ? (
          <span style={{ position: "absolute", left: 40, top: 2, width: 20, height: 20, borderRadius: 99, background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`, color: "#fff", fontSize: 11, display: "grid", placeItems: "center" }}>★</span>
        ) : null}
        <span style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontFamily: playfair, fontSize: 19, color: C.softBlack, fontWeight: 600 }}>{v.n}</span>
          <span style={{ fontFamily: inter, fontSize: 11, letterSpacing: 1.4, textTransform: "uppercase", color: C.goldDeep }}>{v.c}</span>
        </span>
      </div>
      <span style={{
        display: "block", width: 10, height: 10, borderRadius: 99, margin: "6px auto 0",
        background: v.star ? C.goldDeep : C.softBlack, boxShadow: `0 0 0 6px rgba(201,169,97,.25)`,
      }} />
    </div>
  );
};

export const MapScene: React.FC = () => {
  const frame = useCurrentFrame();

  // camera: wide -> tighter, gentle drift
  const zoom = interpolate(frame, [0, 60, 112], [1.28, 1.05, 1.12], { extrapolateRight: "clamp" });
  const tx = interpolate(frame, [0, 112], [50, -40]);
  const ty = interpolate(frame, [0, 112], [30, -20]);

  // radar sweep
  const radar = (frame % 55) / 55;

  return (
    <AbsoluteFill style={{ background: "#F7F2E8", overflow: "hidden" }}>
      {/* Map plate */}
      <AbsoluteFill style={{ transform: `scale(${zoom}) translate(${tx}px, ${ty}px)` }}>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 45% 45%, #FBF8F1, #EFE7D6)" }} />
        {/* grid */}
        <AbsoluteFill style={{
          backgroundImage: `linear-gradient(rgba(201,169,97,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(201,169,97,.16) 1px, transparent 1px)`,
          backgroundSize: "90px 90px", opacity: 0.9,
        }} />
        {/* roads / rivers */}
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
          {[
            "M -100 700 C 300 600, 500 820, 900 700 S 1500 520, 2050 640",
            "M -50 300 C 400 380, 700 180, 1100 320 S 1600 460, 2000 300",
            "M 300 -50 C 380 300, 260 600, 460 1120",
            "M 1250 -50 C 1180 320, 1400 620, 1300 1130",
          ].map((d, i) => {
            const len = 3000;
            const p = interpolate(frame, [i * 6, 60 + i * 6], [0, 1], { extrapolateRight: "clamp" });
            return <path key={i} d={d} fill="none" stroke={i < 2 ? "rgba(184,147,90,.45)" : "rgba(42,38,32,.10)"} strokeWidth={i < 2 ? 3 : 8}
              strokeDasharray={len} strokeDashoffset={len * (1 - p)} strokeLinecap="round" />;
          })}
          {/* city blobs */}
          {[[520, 380, 130], [1320, 700, 160], [880, 880, 100], [1500, 260, 90]].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r as number} fill="rgba(201,169,97,.10)" />
          ))}
        </svg>

        {/* search radius */}
        <div style={{
          position: "absolute", left: "50%", top: "44%", width: 520, height: 520, marginLeft: -260, marginTop: -260,
          borderRadius: "50%", border: `2px dashed rgba(184,147,90,.55)`, background: "rgba(201,169,97,.08)",
          transform: `scale(${interpolate(frame, [6, 40], [0.2, 1], { extrapolateRight: "clamp" })})`,
        }} />
        <div style={{
          position: "absolute", left: "50%", top: "44%", width: 520, height: 520, marginLeft: -260, marginTop: -260,
          borderRadius: "50%", border: `2px solid rgba(184,147,90,${0.5 * (1 - radar)})`,
          transform: `scale(${0.3 + radar * 1.15})`,
        }} />

        {VENDORS.map((v, i) => <Pill key={v.n} v={v} delay={14 + i * 6} />)}
      </AbsoluteFill>

      {/* UI overlay */}
      <div style={{ position: "absolute", top: 54, left: 80, display: "flex", flexDirection: "column", gap: 18 }}>
        <Eyebrow delay={2}>Annuaire · 25 prestataires</Eyebrow>
        <div style={{ fontFamily: playfair, fontSize: 62, color: C.softBlack, opacity: useIn(4, 200, 90) }}>
          Nos prestataires <span style={{ fontFamily: italiana, color: C.goldDeep }}>de confiance</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {["Autour de moi", "Photographe", "Lieu", "DJ", "Traiteur"].map((f, i) => {
            const s = useIn(10 + i * 4, 18, 190);
            return (
              <span key={f} style={{
                fontFamily: inter, fontSize: 15, padding: "10px 18px", borderRadius: 99, opacity: s,
                transform: `translateY(${(1 - s) * 12}px)`,
                background: i === 0 ? C.softBlack : "rgba(255,255,255,.92)", color: i === 0 ? C.ivory : C.softBlack,
                border: `1px solid rgba(42,38,32,.10)`, boxShadow: "0 10px 22px -16px rgba(42,38,32,.6)",
              }}>{i === 0 ? "◎ " : ""}{f}</span>
            );
          })}
        </div>
      </div>

      <Caption icon="⌖" pre="Trouvez vos" strong="prestataires" post="près de chez vous." delay={22} size={38}
        style={{ position: "absolute", bottom: 70, left: 80 }} />
    </AbsoluteFill>
  );
};
