import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { inter, playfair } from "../fonts";

/* ---------- Projection ---------- */
const LNG = [-5.4, 8.9];
const LAT = [41.2, 51.4];
export const W = 1920;
export const H = 1080;

/** Projette lat/lng dans un espace 1920x1080 (équirectangulaire corrigé) */
export const proj = (lat: number, lng: number) => {
  const x = ((lng - LNG[0]) / (LNG[1] - LNG[0])) * 1140 + 540;
  const y = ((LAT[1] - lat) / (LAT[1] - LAT[0])) * 1010 + 40;
  return { x, y };
};

/* Contour stylisé de la France métropolitaine (lng, lat) */
const HEX: [number, number][] = [
  [2.55, 51.05], [1.6, 50.9], [1.55, 50.1], [0.2, 49.7], [-0.3, 49.3], [-1.2, 49.35],
  [-1.6, 49.7], [-1.95, 49.4], [-1.5, 48.62], [-2.5, 48.62], [-3.5, 48.8], [-4.8, 48.5],
  [-4.3, 47.9], [-3.0, 47.5], [-2.2, 47.3], [-1.8, 46.7], [-1.2, 46.3], [-1.05, 45.6],
  [-0.8, 45.3], [-1.2, 44.6], [-1.4, 43.6], [-1.78, 43.35], [-1.0, 43.05], [0.6, 42.7],
  [1.7, 42.5], [3.05, 42.45], [3.1, 43.0], [4.2, 43.45], [5.0, 43.3], [5.6, 43.18],
  [6.5, 43.1], [7.52, 43.75], [7.0, 44.2], [6.9, 45.1], [6.8, 45.9], [6.1, 46.2],
  [6.4, 46.5], [6.9, 47.3], [7.6, 47.6], [7.6, 48.6], [8.22, 48.98], [7.0, 49.2],
  [6.4, 49.5], [6.4, 49.82], [5.8, 49.55], [5.0, 49.8], [4.2, 49.95], [4.85, 50.15],
  [4.2, 50.3], [3.7, 50.35], [3.2, 50.5],
];

const CORSE: [number, number][] = [
  [8.62, 42.72], [9.4, 42.92], [9.56, 42.12], [9.2, 41.38], [8.8, 41.6], [8.55, 42.2],
];

const toPath = (pts: [number, number][]) =>
  pts
    .map(([lng, lat], i) => {
      const p = proj(lat, lng);
      return `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ") + " Z";

export const FRANCE_PATH = toPath(HEX);
export const CORSE_PATH = toPath(CORSE);

/* ---------- Fond de carte ---------- */
export const MapPlate: React.FC<{ draw: number; children?: React.ReactNode }> = ({ draw, children }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 48% 42%, #FCFAF4, #EFE7D6 70%, #E7DCC6)" }} />
      <div
        style={{
          position: "absolute", inset: 0, opacity: 0.75,
          backgroundImage:
            "linear-gradient(rgba(201,169,97,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(201,169,97,.14) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
          transform: `translate(${(frame * 0.15) % 80}px, ${(frame * 0.08) % 80}px)`,
        }}
      />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="fFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFDF6" />
            <stop offset="1" stopColor="#F3E9D4" />
          </linearGradient>
          <filter id="fShadow" x="-20%" y="-20%" width="150%" height="150%">
            <feDropShadow dx="0" dy="26" stdDeviation="26" floodColor="rgba(120,96,52,.35)" />
          </filter>
        </defs>
        {[FRANCE_PATH, CORSE_PATH].map((d, i) => (
          <g key={i} filter="url(#fShadow)">
            <path d={d} fill="url(#fFill)" opacity={interpolate(draw, [0.35, 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
            <path
              d={d}
              fill="none"
              stroke={C.goldDeep}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeDasharray={5200}
              strokeDashoffset={5200 * (1 - draw)}
            />
          </g>
        ))}
        {/* rivières stylisées */}
        <g opacity={interpolate(draw, [0.6, 1], [0, 0.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
          {[
            "M 780 250 C 860 400, 900 520, 860 700",
            "M 1180 300 C 1120 470, 1180 640, 1120 820",
            "M 620 640 C 780 700, 980 660, 1180 720",
          ].map((d, i) => (
            <path key={i} d={d} fill="none" stroke="rgba(120,150,170,.55)" strokeWidth={4} strokeLinecap="round" />
          ))}
        </g>
      </svg>
      {children}
    </div>
  );
};

/* ---------- Pastille prestataire (comme dans l'app) ---------- */
export const Pin: React.FC<{
  lat: number; lng: number; name: string; city: string; cat: string;
  img?: string; appear: number; float?: number; dim?: number; scale?: number;
}> = ({ lat, lng, name, city, cat, img, appear, float = 0, dim = 1, scale = 1 }) => {
  const p = proj(lat, lng);
  const s = Math.max(0, Math.min(1, appear));
  const drop = (1 - s) * 70;
  return (
    <div
      style={{
        position: "absolute", left: p.x, top: p.y, transform: `translate(-50%,-100%)`,
        opacity: Math.min(1, s * 1.6) * dim, zIndex: Math.round(p.y),
      }}
    >
      <div style={{ transform: `translateY(${drop + float}px) scale(${(0.72 + s * 0.28) * scale})`, transformOrigin: "bottom center" }}>
        <div
          style={{
            display: "flex", alignItems: "center", gap: 10, background: "#fff", borderRadius: 99,
            padding: "6px 18px 6px 6px", border: "1.5px solid rgba(201,169,97,.55)",
            boxShadow: "0 18px 34px -16px rgba(90,70,32,.75)", whiteSpace: "nowrap",
          }}
        >
          <span style={{ position: "relative", width: 40, height: 40, borderRadius: 99, overflow: "hidden", flexShrink: 0, background: C.ivoryDeep }}>
            {img ? <Img src={staticFile(img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
          </span>
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: playfair, fontSize: 18, fontWeight: 600, color: C.softBlack }}>{name}</span>
            <span style={{ fontFamily: inter, fontSize: 10.5, letterSpacing: 1.3, textTransform: "uppercase", color: C.goldDeep }}>
              {city} · {cat}
            </span>
          </span>
          <span
            style={{
              width: 20, height: 20, borderRadius: 99, background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`,
              color: "#fff", fontSize: 11, display: "grid", placeItems: "center", flexShrink: 0,
            }}
          >
            ★
          </span>
        </div>
        <span
          style={{
            display: "block", width: 10, height: 10, borderRadius: 99, margin: "5px auto 0",
            background: C.goldDeep, boxShadow: "0 0 0 6px rgba(201,169,97,.22)",
          }}
        />
      </div>
    </div>
  );
};

/* Point simple (densité) */
export const Dot: React.FC<{ lat: number; lng: number; appear: number; size?: number }> = ({ lat, lng, appear, size = 12 }) => {
  const p = proj(lat, lng);
  const s = Math.max(0, Math.min(1, appear));
  return (
    <span
      style={{
        position: "absolute", left: p.x, top: p.y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2,
        borderRadius: 99, background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`, border: "2px solid #fff",
        opacity: s, transform: `scale(${0.4 + s * 0.6})`, boxShadow: "0 4px 10px rgba(90,70,32,.4)",
      }}
    />
  );
};
