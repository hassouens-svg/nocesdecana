import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { inter, italiana, playfair } from "../fonts";
import { Browser, Caption, Eyebrow, IvoryBg, Logo, Rings, Shot, Sparkles, Title, useIn } from "../components/Ui";
import { Dot, FRANCE_PATH, MapPlate, Pin, proj } from "../components/France";
import { ALL_DOTS, CATEGORIES, FEATURED, NEARBY } from "../data/vendors";

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/* ===================== 1. HOOK ===================== */
export const VHook: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [6, 90], [0, 1], { extrapolateRight: "clamp" });
  const out = interpolate(frame, [120, 151], [1, 0], { extrapolateLeft: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <IvoryBg />
      <AbsoluteFill style={{ opacity: 0.35, transform: "scale(.82) translateX(340px)" }}>
        <svg width={1920} height={1080}>
          <path
            d={FRANCE_PATH}
            fill="none"
            stroke={C.goldDeep}
            strokeWidth={2.5}
            strokeDasharray={5200}
            strokeDashoffset={5200 * (1 - draw)}
          />
        </svg>
      </AbsoluteFill>
      <Sparkles count={30} />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 130, gap: 26 }}>
        <Eyebrow delay={4}>Annuaire Noces de Cana</Eyebrow>
        <Title delay={10} size={104} style={{ maxWidth: 1150 }}>
          Les bons prestataires,
          <br />
          <span style={{ fontFamily: italiana, color: C.goldDeep }}>le cœur d’un mariage réussi</span>
        </Title>
        <div style={{ opacity: useIn(34, 200, 90) }}>
          <Rings size={130} delay={36} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 2. CARTE DE FRANCE + COMPTEUR ===================== */
const Counter: React.FC<{ to: number; delay: number; label: string; sub?: string; big?: boolean }> = ({ to, delay, label, sub, big }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 62], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const eased = 1 - Math.pow(1 - p, 3);
  const s = useIn(delay - 6, 200, 90);
  return (
    <div style={{ opacity: s, transform: `translateY(${(1 - s) * 18}px)` }}>
      <div style={{ fontFamily: playfair, fontSize: big ? 112 : 62, lineHeight: 1.12, color: C.softBlack, fontWeight: 700 }}>
        {Math.round(to * eased)}
        <span style={{ color: C.goldDeep }}>+</span>
      </div>
      <div style={{ fontFamily: inter, fontSize: big ? 19 : 15, letterSpacing: 5, textTransform: "uppercase", color: C.goldDeep, marginTop: 8 }}>
        {label}
      </div>
      {sub ? <div style={{ fontFamily: inter, fontSize: 15, color: "rgba(42,38,32,.6)", marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
};

export const VMapFrance: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [0, 62], [0, 1], { extrapolateRight: "clamp" });
  const zoom = interpolate(frame, [0, 258], [1.06, 1.16], { extrapolateRight: "clamp" });
  const px = interpolate(frame, [0, 258], [10, -50]);
  return (
    <AbsoluteFill style={{ background: "#F7F2E8", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom}) translateX(${px}px)` }}>
        <MapPlate draw={draw}>
          {ALL_DOTS.map((d, i) => (
            <Dot key={i} lat={d.la} lng={d.lo} appear={clamp((frame - 52 - (i % 90) * 1.5) / 12)} size={11} />
          ))}
          {FEATURED.slice(0, 8).map((v, i) => (
            <Pin
              key={v.n}
              lat={v.la}
              lng={v.lo}
              name={v.n}
              city={v.c}
              cat={v.k}
              img={v.img}
              appear={clamp((frame - 96 - i * 13) / 14)}
              float={Math.sin((frame + i * 30) * 0.05) * 4}
              scale={0.92}
            />
          ))}
        </MapPlate>
      </AbsoluteFill>

      {/* Panneau chiffres */}
      <div
        style={{
          position: "absolute", left: 78, top: 96, width: 400, padding: "40px 42px", borderRadius: 26,
          background: "rgba(255,255,255,.86)", border: "1px solid rgba(201,169,97,.45)",
          boxShadow: "0 50px 90px -50px rgba(90,70,32,.6)", backdropFilter: "blur(6px)",
          opacity: useIn(10, 200, 90), display: "flex", flexDirection: "column", gap: 30,
        }}
      >
        <Eyebrow delay={12}>Prestataires sélectionnés</Eyebrow>
        <Counter to={330} delay={26} label="professionnels" big />
        <div style={{ height: 1, background: "rgba(201,169,97,.4)" }} />
        <Counter to={195} delay={92} label="villes en France" />
        <Counter to={20} delay={140} label="catégories de métiers" />
      </div>

      <Caption
        icon="⌖"
        pre="Toute la France,"
        strong="sur une carte"
        delay={150}
        size={40}
        style={{ position: "absolute", bottom: 66, left: 78 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 3. CATÉGORIES ===================== */
export const VCategories: React.FC = () => {
  const frame = useCurrentFrame();
  const active = Math.min(CATEGORIES.length - 1, Math.floor(interpolate(frame, [26, 170], [0, CATEGORIES.length], { extrapolateRight: "clamp" })));
  return (
    <AbsoluteFill style={{ background: "#F7F2E8", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: "scale(1.14) translateX(-160px)", opacity: 0.98 }}>
        <MapPlate draw={1}>
          {ALL_DOTS.map((d, i) => {
            const on = i % CATEGORIES.length === active;
            return <Dot key={i} lat={d.la} lng={d.lo} appear={on ? 1 : 0.24} size={on ? 15 : 9} />;
          })}
        </MapPlate>
      </AbsoluteFill>

      {/* Colonne filtres, comme dans l'app */}
      <div
        style={{
          position: "absolute", right: 70, top: 76, width: 620, padding: "36px 38px", borderRadius: 26,
          background: "rgba(255,255,255,.92)", border: "1px solid rgba(201,169,97,.45)",
          boxShadow: "0 50px 100px -50px rgba(90,70,32,.65)", opacity: useIn(4, 200, 90),
        }}
      >
        <Eyebrow delay={6}>Filtrer par métier</Eyebrow>
        <div style={{ fontFamily: playfair, fontSize: 44, color: C.softBlack, margin: "14px 0 24px" }}>
          Chaque métier, <span style={{ fontFamily: italiana, color: C.goldDeep }}>ses experts</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {CATEGORIES.map((c, i) => {
            const s = useIn(12 + i * 7, 18, 190);
            const on = i === active;
            return (
              <span
                key={c.k}
                style={{
                  fontFamily: inter, fontSize: 19, padding: "13px 22px", borderRadius: 99, opacity: s,
                  transform: `translateY(${(1 - s) * 14}px) scale(${on ? 1.06 : 1})`,
                  background: on ? `linear-gradient(120deg,${C.gold},${C.goldDeep})` : "#fff",
                  color: on ? "#fff" : C.softBlack,
                  border: `1px solid ${on ? "transparent" : "rgba(42,38,32,.14)"}`,
                  boxShadow: on ? "0 16px 30px -16px rgba(184,147,90,.9)" : "0 8px 18px -14px rgba(42,38,32,.6)",
                  transition: "none",
                }}
              >
                {c.i} {c.k}
                <b style={{ marginLeft: 10, opacity: 0.75, fontWeight: 500 }}>{c.n}</b>
              </span>
            );
          })}
        </div>
      </div>

      <Caption
        icon="❋"
        pre="Photographes, traiteurs, DJ,"
        strong="lieux d’exception"
        delay={40}
        size={38}
        style={{ position: "absolute", bottom: 62, left: 78 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 4. GÉOLOCALISATION ===================== */
export const VGeo: React.FC = () => {
  const frame = useCurrentFrame();
  const me = proj(47.22, 5.02);
  const zoom = interpolate(frame, [0, 74, 171], [1.1, 1.55, 1.7], { extrapolateRight: "clamp" });
  const radar = (frame % 48) / 48;

  return (
    <AbsoluteFill style={{ background: "#F7F2E8", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: `${(me.x / 1920) * 100}% ${(me.y / 1080) * 100}%`,
        }}
      >
        <MapPlate draw={1}>
          {ALL_DOTS.map((d, i) => (
            <Dot key={i} lat={d.la} lng={d.lo} appear={0.5} size={4} />
          ))}
          {/* rayon de recherche */}
          <div
            style={{
              position: "absolute", left: me.x, top: me.y, width: 300, height: 300, marginLeft: -150, marginTop: -150,
              borderRadius: "50%", border: "1.2px dashed rgba(184,147,90,.85)", background: "rgba(201,169,97,.10)",
              transform: `scale(${interpolate(frame, [10, 46], [0.1, 1], { extrapolateRight: "clamp" })})`,
            }}
          />
          <div
            style={{
              position: "absolute", left: me.x, top: me.y, width: 300, height: 300, marginLeft: -150, marginTop: -150,
              borderRadius: "50%", border: `1.2px solid rgba(184,147,90,${0.6 * (1 - radar)})`,
              transform: `scale(${0.2 + radar * 1.1})`,
            }}
          />
          {/* ma position */}
          <span
            style={{
              position: "absolute", left: me.x, top: me.y, width: 8, height: 8, marginLeft: -4, marginTop: -4,
              borderRadius: 99, background: C.goldDeep, border: "1.5px solid #fff",
              boxShadow: "0 0 0 4px rgba(201,169,97,.35)",
            }}
          />
          {NEARBY.map((v, i) => (
            <Pin
              key={v.n}
              lat={v.la}
              lng={v.lo}
              name={v.n}
              city={v.c}
              cat={v.k}
              img={v.img}
              appear={clamp((frame - 46 - i * 12) / 13)}
              float={Math.sin((frame + i * 24) * 0.05) * 3}
              scale={0.8}
            />
          ))}
        </MapPlate>
      </AbsoluteFill>

      <div style={{ position: "absolute", top: 62, left: 78, display: "flex", flexDirection: "column", gap: 18 }}>
        <Eyebrow delay={2}>Autour de moi</Eyebrow>
        <div style={{ fontFamily: playfair, fontSize: 58, color: C.softBlack, opacity: useIn(6, 200, 90) }}>
          Activez votre <span style={{ fontFamily: italiana, color: C.goldDeep }}>position</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {["◎ Ma position", "25 km", "50 km", "100 km"].map((f, i) => {
            const s = useIn(14 + i * 6, 18, 190);
            return (
              <span
                key={f}
                style={{
                  fontFamily: inter, fontSize: 17, padding: "11px 20px", borderRadius: 99, opacity: s,
                  transform: `translateY(${(1 - s) * 12}px)`,
                  background: i === 0 ? C.softBlack : "rgba(255,255,255,.95)",
                  color: i === 0 ? C.ivory : C.softBlack,
                  border: "1px solid rgba(42,38,32,.12)", boxShadow: "0 12px 24px -18px rgba(42,38,32,.7)",
                }}
              >
                {f}
              </span>
            );
          })}
        </div>
      </div>

      <Caption
        icon="⌖"
        pre="La carte révèle"
        strong="tout ce qui vous entoure"
        delay={88}
        size={38}
        style={{ position: "absolute", bottom: 62, left: 78 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 5. FICHE PRESTATAIRE ===================== */
export const VProfile: React.FC = () => {
  const frame = useCurrentFrame();
  const s = useIn(2, 22, 130);
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Sparkles count={18} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 60, flexDirection: "row" }}>
        {/* Fiche */}
        <div
          style={{
            width: 760, borderRadius: 26, overflow: "hidden", background: "#fff",
            boxShadow: "0 70px 120px -60px rgba(90,70,32,.75), 0 0 0 1px rgba(201,169,97,.4)",
            opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.96 + s * 0.04})`,
          }}
        >
          <div style={{ height: 260, overflow: "hidden", position: "relative" }}>
            <Img
              src={staticFile("vendors/v1.jpg")}
              style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.05 + frame * 0.0006})` }}
            />
            <span
              style={{
                position: "absolute", top: 18, left: 18, fontFamily: inter, fontSize: 13, letterSpacing: 2,
                textTransform: "uppercase", background: "rgba(255,255,255,.92)", color: C.goldDeep,
                padding: "7px 14px", borderRadius: 99,
              }}
            >
              Photographe
            </span>
          </div>
          <div style={{ padding: "26px 34px 34px" }}>
            <div style={{ fontFamily: playfair, fontSize: 40, color: C.softBlack }}>Mathieu Lavenu Photographie</div>
            <div style={{ fontFamily: inter, fontSize: 16, color: "rgba(42,38,32,.6)", marginTop: 6 }}>
              Lorient · Bretagne
            </div>
            <div style={{ marginTop: 10, color: C.gold, fontSize: 24, letterSpacing: 4, opacity: useIn(16, 200, 90) }}>★★★★★</div>
            <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
              {["☎ Téléphone", "✉ Email", "↗ Site web"].map((t, i) => {
                const b = useIn(22 + i * 8, 18, 190);
                return (
                  <span
                    key={t}
                    style={{
                      fontFamily: inter, fontSize: 16, padding: "12px 20px", borderRadius: 99, opacity: b,
                      transform: `translateY(${(1 - b) * 12}px)`,
                      background: i === 0 ? `linear-gradient(120deg,${C.gold},${C.goldDeep})` : "#FBF7EE",
                      color: i === 0 ? "#fff" : C.softBlack, border: "1px solid rgba(201,169,97,.4)",
                    }}
                  >
                    {t}
                  </span>
                );
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginTop: 24 }}>
              {["vendors/v2.jpg", "vendors/v3.jpg", "vendors/v4.jpg", "vendors/v5.jpg"].map((p, i) => {
                const b = useIn(34 + i * 7, 18, 190);
                return (
                  <span key={p} style={{ height: 96, borderRadius: 12, overflow: "hidden", opacity: b, transform: `scale(${0.86 + b * 0.14})` }}>
                    <Img src={staticFile(p)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Texte */}
        <div style={{ width: 560, display: "flex", flexDirection: "column", gap: 22 }}>
          <Eyebrow delay={8}>Fiche complète</Eyebrow>
          <Title delay={12} size={64}>
            Photos, portfolio,
            <br />
            <span style={{ fontFamily: italiana, color: C.goldDeep }}>contact direct</span>
          </Title>
          <div style={{ fontFamily: inter, fontSize: 22, lineHeight: 1.55, color: "rgba(42,38,32,.72)", opacity: useIn(26, 200, 90) }}>
            Un clic suffit pour tout découvrir : présentation, réalisations et coordonnées vérifiées.
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 6. FAVORIS & ÉTAPES ===================== */
const STEPS = [
  { t: "Favori", i: "♥" },
  { t: "Contacté", i: "☎" },
  { t: "Devis reçu", i: "✉" },
  { t: "Devis validé", i: "✓" },
  { t: "Confirmé", i: "★" },
];

export const VSteps: React.FC = () => {
  const frame = useCurrentFrame();
  const prog = interpolate(frame, [12, 74], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Sparkles count={16} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 46 }}>
        <div style={{ textAlign: "center" }}>
          <Eyebrow delay={2}>Mes prestataires</Eyebrow>
          <Title delay={6} size={68} style={{ marginTop: 14 }}>
            Ajoutez vos favoris, <span style={{ fontFamily: italiana, color: C.goldDeep }}>suivez chaque étape</span>
          </Title>
        </div>

        <div style={{ position: "relative", display: "flex", gap: 26, alignItems: "stretch" }}>
          <span
            style={{
              position: "absolute", left: 70, right: 70, top: 92, height: 3, background: "rgba(201,169,97,.28)",
            }}
          />
          <span
            style={{
              position: "absolute", left: 70, top: 92, height: 3, width: `calc((100% - 140px) * ${prog})`,
              background: `linear-gradient(90deg,${C.gold},${C.goldDeep})`,
            }}
          />
          {STEPS.map((s, i) => {
            const a = useIn(8 + i * 7, 18, 180);
            const done = prog > (i + 0.5) / STEPS.length;
            return (
              <div
                key={s.t}
                style={{
                  width: 250, padding: "34px 26px", borderRadius: 22, background: "#fff",
                  border: `1.5px solid ${done ? C.gold : "rgba(42,38,32,.10)"}`,
                  boxShadow: done ? "0 30px 60px -34px rgba(184,147,90,.9)" : "0 20px 44px -34px rgba(42,38,32,.7)",
                  opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${done ? 1.03 : 1})`,
                  textAlign: "center", zIndex: 2,
                }}
              >
                <span
                  style={{
                    width: 62, height: 62, borderRadius: 99, display: "grid", placeItems: "center", margin: "0 auto",
                    background: done ? `linear-gradient(140deg,${C.gold},${C.goldDeep})` : "#F6F1E6",
                    color: done ? "#fff" : C.goldDeep, fontSize: 26,
                  }}
                >
                  {s.i}
                </span>
                <div style={{ fontFamily: playfair, fontSize: 26, color: C.softBlack, marginTop: 16 }}>{s.t}</div>
                <div style={{ fontFamily: inter, fontSize: 14, color: "rgba(42,38,32,.5)", marginTop: 6 }}>
                  Étape {i + 1}/5
                </div>
              </div>
            );
          })}
        </div>

        <Caption icon="◆" pre="Tout est réuni," strong="au même endroit" delay={50} size={38} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 7. CTA ===================== */
export const VCta: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.5 + Math.sin(frame * 0.05) * 0.5;
  const sweep = interpolate(frame, [24, 96], [-40, 140], { extrapolateRight: "clamp" });
  const chips = [
    { i: "✦", t: "Mode démo gratuit", s: "Testez la plateforme en 1 clic" },
    { i: "◆", t: "Tout-en-un", s: "Budget, invités, plan de table, prestataires" },
    { i: "☎", t: "Prestataire ?", s: "Inscrivez-vous gratuitement à l’annuaire" },
  ];
  return (
    <AbsoluteFill>
      <IvoryBg />
      {/* halo doré animé */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 34%, rgba(201,169,97,${0.16 + glow * 0.16}), transparent 55%), radial-gradient(circle at ${
            30 + Math.sin(frame * 0.014) * 18
          }% 88%, rgba(228,211,163,.4), transparent 55%)`,
        }}
      />
      {/* cercles concentriques qui respirent */}
      {[0, 1, 2].map((i) => {
        const p = ((frame + i * 46) % 138) / 138;
        return (
          <span
            key={i}
            style={{
              position: "absolute", left: "50%", top: "34%", width: 520, height: 520, marginLeft: -260, marginTop: -260,
              borderRadius: "50%", border: `1.5px solid rgba(184,147,90,${0.35 * (1 - p)})`,
              transform: `scale(${0.4 + p * 1.5})`,
            }}
          />
        );
      })}
      <Sparkles count={26} color={C.goldDeep} />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 22 }}>
        <Logo width={430} delay={2} />
        <div
          style={{
            opacity: useIn(16, 200, 90), color: C.goldDeep, fontFamily: inter, fontSize: 16,
            letterSpacing: 8, textTransform: "uppercase",
          }}
        >
          330+ prestataires · 195 villes
        </div>

        <div
          style={{
            position: "relative", overflow: "hidden", marginTop: 6, textAlign: "center",
            fontFamily: playfair, fontSize: 60, color: C.softBlack, lineHeight: 1.16, maxWidth: 1320,
            opacity: useIn(24, 22, 130),
            transform: `translateY(${(1 - useIn(24, 22, 130)) * 26}px)`,
          }}
        >
          Testez <span style={{ fontFamily: italiana, color: C.goldDeep }}>Noces de Cana</span> en mode démo,
          <br />
          la plateforme tout-en-un de votre mariage
          <span
            style={{
              position: "absolute", top: 0, bottom: 0, left: `${sweep}%`, width: "22%",
              background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.75), rgba(255,255,255,0))",
              transform: "skewX(-14deg)",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 18, marginTop: 22 }}>
          {chips.map((c, i) => {
            const b = useIn(44 + i * 9, 18, 170);
            return (
              <div
                key={c.t}
                style={{
                  width: 350, padding: "24px 26px", borderRadius: 20, background: "rgba(255,255,255,.94)",
                  border: "1px solid rgba(201,169,97,.5)", boxShadow: "0 34px 70px -40px rgba(90,70,32,.55)",
                  opacity: b, transform: `translateY(${(1 - b) * 34}px) scale(${0.94 + b * 0.06})`,
                  display: "flex", gap: 14, alignItems: "flex-start", textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 44, height: 44, flex: "0 0 44px", borderRadius: 12, display: "grid", placeItems: "center",
                    background: `linear-gradient(140deg,${C.goldLight},${C.goldDeep})`, color: "#fff", fontSize: 20,
                  }}
                >
                  {c.i}
                </span>
                <span>
                  <span style={{ display: "block", fontFamily: playfair, fontSize: 25, color: C.softBlack }}>{c.t}</span>
                  <span style={{ display: "block", fontFamily: inter, fontSize: 15, color: "rgba(42,38,32,.62)", marginTop: 5, lineHeight: 1.4 }}>
                    {c.s}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 26, display: "flex", alignItems: "center", gap: 14, padding: "19px 44px", borderRadius: 99,
            background: `linear-gradient(120deg,${C.gold},${C.goldDeep})`, color: "#fff",
            fontFamily: inter, fontWeight: 700, fontSize: 25, letterSpacing: 1,
            boxShadow: `0 26px 60px -26px rgba(184,147,90,${0.6 + glow * 0.4})`,
            opacity: useIn(76, 200, 90),
            transform: `scale(${1 + Math.sin(frame * 0.09) * 0.014})`,
          }}
        >
          ✦ Essayer gratuitement
        </div>
        <div style={{ fontFamily: italiana, fontSize: 34, color: C.goldDeep, letterSpacing: 5, opacity: useIn(94, 200, 90), marginTop: 8 }}>
          nocesdecana.app
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{ opacity: interpolate(frame, [182, 204], [0, 1], { extrapolateLeft: "clamp" }), background: "#FFFDF7" }}
      />
    </AbsoluteFill>
  );
};


/* Aperçus réels de l'app (bureau/mobile) utilisés en incrustation */
export const AppOverlay: React.FC<{ delay?: number }> = ({ delay = 0 }) => {
  const s = useIn(delay, 200, 90);
  return (
    <div style={{ position: "absolute", right: 70, bottom: 60, opacity: s * 0.98, transform: `translateY(${(1 - s) * 40}px)` }}>
      <Browser width={620}>
        <Shot src="shots/presta-map-desk.png" height={330} from={0} to={-120} />
      </Browser>
    </div>
  );
};
