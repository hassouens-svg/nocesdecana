import React from "react";
import { Img, staticFile } from "remotion";
import { C } from "../theme";
import { inter, playfair } from "../fonts";
import { MAPS } from "../data/mapmeta";

export const W = 1920;
export const H = 1080;

type MapKey = keyof typeof MAPS;

/** Web Mercator → pixel dans la mosaïque (déjà mise à l'échelle retina) */
export const mapPx = (key: MapKey, lat: number, lng: number) => {
  const m = MAPS[key];
  const n = 256 * 2 ** m.z;
  const x = ((lng + 180) / 360) * n;
  const s = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
  return { x: (x - m.ox) * m.s, y: (y - m.oy) * m.s };
};

/** Zoom permettant d'inscrire une emprise géographique dans une zone d'écran */
export const fitZoom = (key: MapKey, lat0: number, lat1: number, lng0: number, lng1: number, w: number, h: number) => {
  const a = mapPx(key, lat1, lng0);
  const b = mapPx(key, lat0, lng1);
  return Math.min(w / (b.x - a.x), h / (b.y - a.y));
};

export type Project = (lat: number, lng: number) => { x: number; y: number };

/** Fond de carte réel (tuiles CARTO) avec projection exacte */
export const RealMap: React.FC<{
  map: MapKey;
  zoom: number;
  cLat: number;
  cLng: number;
  ox?: number;
  oy?: number;
  children?: (project: Project) => React.ReactNode;
}> = ({ map, zoom, cLat, cLng, ox = 0, oy = 0, children }) => {
  const m = MAPS[map];
  const c = mapPx(map, cLat, cLng);
  const left = W / 2 - c.x * zoom + ox;
  const top = H / 2 - c.y * zoom + oy;
  const project: Project = (lat, lng) => {
    const p = mapPx(map, lat, lng);
    return { x: left + p.x * zoom, y: top + p.y * zoom };
  };
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#DCE2E3" }}>
      <Img
        src={staticFile(`map/${map}.jpg`)}
        style={{ position: "absolute", left, top, width: m.w * zoom, height: m.h * zoom }}
      />
      {/* teinte ivoire / or pour rester dans la charte */}
      <div style={{ position: "absolute", inset: 0, background: "rgba(247,242,232,.26)" }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(255,253,247,0) 40%, rgba(201,169,97,.16) 78%, rgba(160,128,66,.3) 100%)",
        }}
      />
      {children?.(project)}
    </div>
  );
};

const Thumb: React.FC<{ img?: string; name: string; size: number }> = ({ img, name, size }) => (
  <span
    style={{
      position: "relative",
      width: size,
      height: size,
      borderRadius: 99,
      overflow: "hidden",
      flexShrink: 0,
      display: "grid",
      placeItems: "center",
      background: `linear-gradient(140deg,${C.goldLight},${C.goldDeep})`,
      color: "#fff",
      fontFamily: playfair,
      fontSize: size * 0.46,
    }}
  >
    {name.trim().slice(0, 1).toUpperCase()}
    {img ? (
      <Img src={staticFile(img)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
    ) : null}
  </span>
);

/** Pastille prestataire identique à l'app, positionnée en pixels écran */
export const MapPin: React.FC<{
  x: number;
  y: number;
  name: string;
  city: string;
  cat: string;
  img?: string;
  appear: number;
  float?: number;
  scale?: number;
  star?: boolean;
}> = ({ x, y, name, city, cat, img, appear, float = 0, scale = 1, star = true }) => {
  const s = Math.max(0, Math.min(1, appear));
  if (s <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%,-100%)",
        opacity: Math.min(1, s * 1.5),
        zIndex: Math.round(y),
      }}
    >
      <div
        style={{
          transform: `translateY(${(1 - s) * 60 + float}px) scale(${(0.74 + s * 0.26) * scale})`,
          transformOrigin: "bottom center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            background: "#fff",
            borderRadius: 99,
            padding: "6px 20px 6px 6px",
            border: "1.5px solid rgba(201,169,97,.6)",
            boxShadow: "0 20px 36px -16px rgba(90,70,32,.75)",
            whiteSpace: "nowrap",
          }}
        >
          <Thumb img={img} name={name} size={42} />
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: playfair, fontSize: 20, fontWeight: 600, color: C.softBlack, lineHeight: 1.15 }}>
              {name}
            </span>
            <span
              style={{
                fontFamily: inter,
                fontSize: 11,
                letterSpacing: 1.3,
                textTransform: "uppercase",
                color: C.goldDeep,
              }}
            >
              {city} · {cat}
            </span>
          </span>
          {star ? (
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 99,
                background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`,
                color: "#fff",
                fontSize: 12,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              ★
            </span>
          ) : null}
        </div>
        <span
          style={{
            display: "block",
            width: 10,
            height: 10,
            borderRadius: 99,
            margin: "5px auto 0",
            background: C.goldDeep,
            boxShadow: "0 0 0 6px rgba(201,169,97,.24)",
          }}
        />
      </div>
    </div>
  );
};

/** Point de densité */
export const MapDot: React.FC<{ x: number; y: number; appear: number; size?: number }> = ({ x, y, appear, size = 12 }) => {
  const s = Math.max(0, Math.min(1, appear));
  if (s <= 0) return null;
  return (
    <span
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        borderRadius: 99,
        background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`,
        border: "2px solid #fff",
        opacity: s,
        transform: `scale(${0.35 + s * 0.65})`,
        boxShadow: "0 4px 10px rgba(90,70,32,.45)",
      }}
    />
  );
};
