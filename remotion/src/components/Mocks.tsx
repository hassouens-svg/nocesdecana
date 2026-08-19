import React from "react";
import { interpolate, useCurrentFrame, Img, staticFile } from "remotion";
import { C } from "../theme";
import { inter, playfair, italiana } from "../fonts";
import { useIn } from "./Ui";

const Head: React.FC<{ title: string }> = ({ title }) => (
  <div style={{ padding: "46px 18px 12px", background: "#fff", borderBottom: `1px solid ${C.ivoryDeep}` }}>
    <div style={{ fontFamily: italiana, fontSize: 15, color: C.goldDeep, letterSpacing: 3 }}>Claire &amp; Julien</div>
    <div style={{ fontFamily: playfair, fontSize: 22, color: C.softBlack, marginTop: 4 }}>{title}</div>
  </div>
);

const Row: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ display: "flex", gap: 8, ...style }}>{children}</div>
);

const Kpi: React.FC<{ label: string; value: string; color?: string; delay?: number }> = ({ label, value, color = C.softBlack, delay = 0 }) => {
  const s = useIn(delay, 18, 170);
  return (
    <div style={{
      flex: 1, background: "#fff", border: `1px solid ${C.ivoryDeep}`, borderRadius: 10, padding: "10px 12px",
      opacity: s, transform: `translateY(${(1 - s) * 16}px)`,
    }}>
      <div style={{ fontFamily: inter, fontSize: 9, letterSpacing: 1.6, color: "#9a8f7c", textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontFamily: playfair, fontSize: 26, color, marginTop: 2 }}>{value}</div>
    </div>
  );
};

/* Count-up number */
const Count: React.FC<{ to: number; delay?: number; suffix?: string }> = ({ to, delay = 0, suffix = "" }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame - delay, [0, 30], [0, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <>{Math.round(v).toLocaleString("fr-FR")}{suffix}</>;
};

export const ScreenGuests: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
    <Head title="Gestion des invités" />
    <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
      <Row>
        <Kpi label="Total" value={<Count to={200} delay={6} /> as unknown as string} delay={4} />
        <Kpi label="Confirmés" value={<Count to={134} delay={10} /> as unknown as string} color="#3f7d52" delay={8} />
      </Row>
      <Row>
        <Kpi label="Refusés" value="33" color={C.red} delay={12} />
        <Kpi label="Sans réponse" value="33" color={C.goldDeep} delay={14} />
      </Row>
      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
        {["Tous", "Confirmés", "Refusés"].map((t, i) => {
          const s = useIn(18 + i * 4, 18, 180);
          return (
            <span key={t} style={{
              fontFamily: inter, fontSize: 10, padding: "6px 10px", borderRadius: 99, opacity: s,
              background: i === 1 ? C.softBlack : "#fff", color: i === 1 ? C.ivory : C.softBlack,
              border: `1px solid ${C.ivoryDeep}`,
            }}>{t}</span>
          );
        })}
      </div>
      {["Famille Kouassi · 4", "Marie & Paul · 2", "Table d'honneur · 8", "Amis Dijon · 6", "Cousins · 5"].map((g, i) => {
        const s = useIn(22 + i * 6, 18, 180);
        return (
          <div key={g} style={{
            background: "#fff", borderRadius: 8, padding: "10px 12px", border: `1px solid ${C.ivoryDeep}`,
            display: "flex", justifyContent: "space-between", alignItems: "center",
            opacity: s, transform: `translateX(${(1 - s) * 30}px)`,
          }}>
            <span style={{ fontFamily: inter, fontSize: 12, color: C.softBlack }}>{g}</span>
            <span style={{ fontFamily: inter, fontSize: 10, color: "#3f7d52" }}>✓ RSVP</span>
          </div>
        );
      })}
    </div>
  </div>
);

export const ScreenBudget: React.FC = () => {
  const frame = useCurrentFrame();
  const lines = [
    { l: "Traiteur", v: 0.72, a: "9 800 €" },
    { l: "Lieu", v: 0.55, a: "6 200 €" },
    { l: "Photo / Vidéo", v: 0.38, a: "3 400 €" },
    { l: "Décoration", v: 0.26, a: "1 900 €" },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
      <Head title="Budget & épargne" />
      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        <Row>
          <Kpi label="Budget total" value={<Count to={28800} delay={4} suffix=" €" /> as unknown as string} delay={2} />
          <Kpi label="Épargné" value={<Count to={12400} delay={10} suffix=" €" /> as unknown as string} color="#3f7d52" delay={6} />
        </Row>
        {lines.map((b, i) => {
          const w = interpolate(frame - (10 + i * 7), [0, 26], [0, b.v], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={b.l} style={{ background: "#fff", border: `1px solid ${C.ivoryDeep}`, borderRadius: 8, padding: "9px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: inter, fontSize: 11, color: C.softBlack }}>
                <span>{b.l}</span><span style={{ color: C.goldDeep }}>{b.a}</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: C.ivoryDeep, marginTop: 7, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${w * 100}%`, background: `linear-gradient(90deg, ${C.goldLight}, ${C.goldDeep})` }} />
              </div>
            </div>
          );
        })}
        <div style={{ background: "#fff", border: `1px solid ${C.goldLight}`, borderRadius: 8, padding: "10px 12px" }}>
          <div style={{ fontFamily: inter, fontSize: 10, letterSpacing: 1.4, color: C.goldDeep, textTransform: "uppercase" }}>Plan d'épargne · 400 € / mois</div>
          <div style={{ display: "flex", gap: 5, marginTop: 8 }}>
            {new Array(10).fill(0).map((_, i) => {
              const on = frame > 30 + i * 4;
              return <span key={i} style={{
                width: 18, height: 18, borderRadius: 4, display: "grid", placeItems: "center", fontSize: 10, color: "#fff",
                background: on ? `linear-gradient(140deg,${C.gold},${C.goldDeep})` : C.ivoryDeep,
              }}>{on ? "✓" : ""}</span>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ScreenSeating: React.FC = () => {
  const frame = useCurrentFrame();
  const tables = [
    { x: 26, y: 24, w: 92, h: 58, n: "Table 1", c: C.gold },
    { x: 150, y: 40, w: 70, h: 70, n: "T2", c: "#8FA98C" },
    { x: 40, y: 128, w: 74, h: 74, n: "T3", c: "#C58C7B" },
    { x: 152, y: 148, w: 100, h: 58, n: "Table 4", c: C.gold },
    { x: 60, y: 236, w: 160, h: 52, n: "Table d'honneur", c: "#7E8FA8" },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
      <Head title="Plan de table" />
      <div style={{ position: "relative", margin: 12, height: 330, background: "#fff", border: `1px solid ${C.ivoryDeep}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${C.ivoryDeep} 1px, transparent 1px), linear-gradient(90deg, ${C.ivoryDeep} 1px, transparent 1px)`, backgroundSize: "22px 22px", opacity: 0.7 }} />
        {tables.map((t, i) => {
          const s = useIn(6 + i * 7, 14, 150);
          const gx = interpolate(s, [0, 1], [t.x + 40, t.x]);
          return (
            <div key={t.n} style={{
              position: "absolute", left: gx, top: t.y, width: t.w, height: t.h, borderRadius: t.w === t.h ? "50%" : 8,
              background: "#fff", border: `2px solid ${t.c}`, boxShadow: `0 8px 18px -10px ${t.c}`,
              display: "grid", placeItems: "center", opacity: s, transform: `scale(${0.8 + s * 0.2})`,
            }}>
              <span style={{ fontFamily: inter, fontSize: 9, color: C.softBlack, textAlign: "center", padding: 4 }}>{t.n}</span>
              {new Array(6).fill(0).map((_, k) => {
                const a = (k / 6) * Math.PI * 2 + frame * 0.006;
                return <span key={k} style={{
                  position: "absolute", left: t.w / 2 + Math.cos(a) * (t.w / 2 + 8) - 4, top: t.h / 2 + Math.sin(a) * (t.h / 2 + 8) - 4,
                  width: 8, height: 8, borderRadius: 99, background: t.c, opacity: 0.75,
                }} />;
              })}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 6, padding: "0 12px", flexWrap: "wrap" }}>
        {[["Adultes", C.gold], ["Enfants", "#8FA98C"], ["Famille", "#C58C7B"], ["Honneur", "#7E8FA8"]].map(([l, c], i) => {
          const s = useIn(40 + i * 4, 18, 180);
          return <span key={l as string} style={{ opacity: s, fontFamily: inter, fontSize: 10, padding: "5px 9px", borderRadius: 99, background: "#fff", border: `1px solid ${c as string}`, color: C.softBlack }}>
            <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: 99, background: c as string, marginRight: 6 }} />{l as string}
          </span>;
        })}
      </div>
    </div>
  );
};

export const ScreenInvitation: React.FC = () => {
  const frame = useCurrentFrame();
  const open = interpolate(frame, [8, 40], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", inset: 0, background: "#0f0d0a" }}>
      <Img src={staticFile("img/premium-floral-arch.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.85, transform: `scale(${1.05 + frame * 0.0004})` }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,.15) 40%, rgba(0,0,0,.6))" }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, clipPath: `inset(${(1 - open) * 50}% 0 ${(1 - open) * 50}% 0)` }}>
        <div style={{ fontFamily: inter, fontSize: 10, letterSpacing: 5, color: "#fff", opacity: 0.85 }}>SAVE THE DATE</div>
        <div style={{ fontFamily: italiana, fontSize: 40, color: "#fff", textAlign: "center", lineHeight: 1.1 }}>Claire<br />&amp; Julien</div>
        <div style={{ width: 40, height: 1, background: C.goldLight }} />
        <div style={{ fontFamily: inter, fontSize: 11, letterSpacing: 3, color: "#fff" }}>24 · 01 · 2027</div>
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          {["242", "12", "53", "20"].map((v) => (
            <span key={v} style={{ background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.35)", borderRadius: 6, padding: "6px 8px", fontFamily: playfair, fontSize: 14, color: "#fff" }}>{v}</span>
          ))}
        </div>
        <span style={{ marginTop: 12, background: `linear-gradient(120deg,${C.gold},${C.goldDeep})`, color: "#fff", fontFamily: inter, fontSize: 11, letterSpacing: 2, padding: "9px 20px", borderRadius: 99 }}>JE CONFIRME MA PRÉSENCE</span>
      </div>
    </div>
  );
};

export const ScreenGallery: React.FC = () => {
  const frame = useCurrentFrame();
  const imgs = ["img/hero-wedding.jpg", "img/premium-candlelight.jpg", "img/premium-mediterranean.jpg", "img/premium-floral-arch.jpg", "img/hero-wedding.jpg", "img/premium-candlelight.jpg"];
  return (
    <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
      <Head title="Galerie & souvenirs" />
      <div style={{ padding: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {imgs.map((src, i) => {
          const s = useIn(4 + i * 6, 16, 160);
          return (
            <div key={i} style={{ borderRadius: 8, overflow: "hidden", height: i % 3 === 0 ? 130 : 100, opacity: s, transform: `scale(${0.86 + s * 0.14})` }}>
              <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          );
        })}
      </div>
      <div style={{ margin: 10, background: "#fff", border: `1px solid ${C.goldLight}`, borderRadius: 10, padding: 12 }}>
        <div style={{ fontFamily: inter, fontSize: 10, letterSpacing: 1.4, textTransform: "uppercase", color: C.goldDeep }}>Note vocale d'un invité</div>
        <div style={{ display: "flex", alignItems: "center", gap: 3, height: 34, marginTop: 8 }}>
          {new Array(34).fill(0).map((_, i) => {
            const h = 6 + Math.abs(Math.sin(frame * 0.12 + i * 0.5)) * 26;
            return <span key={i} style={{ width: 4, height: h, borderRadius: 99, background: i < (frame % 34) ? C.goldDeep : C.ivoryDeep }} />;
          })}
        </div>
      </div>
    </div>
  );
};

export const ScreenTimeline: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
    <Head title="Déroulé du jour J" />
    <div style={{ padding: 12, position: "relative" }}>
      <div style={{ position: "absolute", left: 40, top: 18, bottom: 10, width: 2, background: C.goldLight }} />
      {[["09:00", "Préparatifs & coiffure"], ["11:30", "Cérémonie civile"], ["14:00", "Cérémonie religieuse"], ["16:00", "Photos & cocktail"], ["19:30", "Dîner"], ["23:00", "Ouverture du bal"]].map(([h, l], i) => {
        const s = useIn(4 + i * 7, 18, 170);
        return (
          <div key={h} style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12, opacity: s, transform: `translateX(${(1 - s) * 26}px)` }}>
            <span style={{ fontFamily: inter, fontSize: 11, color: C.goldDeep, width: 38 }}>{h}</span>
            <span style={{ width: 11, height: 11, borderRadius: 99, background: `linear-gradient(140deg,${C.gold},${C.goldDeep})`, boxShadow: `0 0 0 4px rgba(201,169,97,.2)` }} />
            <span style={{ fontFamily: playfair, fontSize: 15, color: C.softBlack, background: "#fff", border: `1px solid ${C.ivoryDeep}`, borderRadius: 8, padding: "9px 12px", flex: 1 }}>{l}</span>
          </div>
        );
      })}
    </div>
  </div>
);

export const ScreenTasks: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, background: C.ivory }}>
    <Head title="Pôles & missions" />
    <div style={{ padding: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {[["Coordination", "92%", C.gold], ["Logistique", "68%", "#8FA98C"], ["Décoration", "45%", "#C58C7B"], ["Audiovisuel", "80%", "#7E8FA8"]].map(([n, p, c], i) => {
        const s = useIn(4 + i * 6, 16, 170);
        return (
          <div key={n as string} style={{ background: "#fff", border: `1px solid ${C.ivoryDeep}`, borderRadius: 10, padding: 11, opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>
            <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 99, background: c as string }} />
            <div style={{ fontFamily: playfair, fontSize: 15, color: C.softBlack, marginTop: 6 }}>{n as string}</div>
            <div style={{ fontFamily: inter, fontSize: 9, color: "#9a8f7c", marginTop: 2 }}>Responsable assigné</div>
            <div style={{ height: 5, background: C.ivoryDeep, borderRadius: 99, marginTop: 8, overflow: "hidden" }}>
              <div style={{ height: "100%", width: p as string, background: c as string }} />
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
