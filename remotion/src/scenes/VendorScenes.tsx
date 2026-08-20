import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { inter, italiana, playfair } from "../fonts";
import { Caption, Eyebrow, IvoryBg, Logo, Rings, Sparkles, Title, useIn } from "../components/Ui";
import { MapDot, MapPin, RealMap, fitZoom } from "../components/RealMap";
import { ALL_DOTS, CATEGORIES, CITIES, FEATURED, HERO, NCATS, NEARBY, TOTAL } from "../data/vendors";

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/* Zooms de référence */
const Z_FRANCE = fitZoom("france", 41.4, 51.2, -5.0, 8.6, 1180, 980);
const Z_DIJON = fitZoom("dijon", 46.92, 47.46, 4.72, 6.16, 1420, 900);

/* ===================== 1. HOOK (156) ===================== */
export const VHook: React.FC = () => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [160, 183], [1, 0], { extrapolateLeft: "clamp" });
  const zoom = interpolate(frame, [0, 156], [Z_FRANCE * 1.02, Z_FRANCE * 1.14]);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <RealMap map="france" zoom={zoom} cLat={46.6} cLng={4.4} ox={330}>
        {(p) => (
          <>
            {ALL_DOTS.map((d, i) => {
              const q = p(d.la, d.lo);
              return <MapDot key={i} x={q.x} y={q.y} appear={clamp((frame - 16 - (i % 60) * 1.1) / 14) * 0.85} size={9} />;
            })}
          </>
        )}
      </RealMap>
      <AbsoluteFill
        style={{ background: "linear-gradient(100deg, rgba(255,253,247,.97) 0%, rgba(255,253,247,.88) 34%, rgba(255,253,247,0) 58%)" }}
      />
      <Sparkles count={24} />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 130, gap: 26 }}>
        <Eyebrow delay={4}>Annuaire Noces de Cana</Eyebrow>
        <Title delay={10} size={100} style={{ maxWidth: 1060 }}>
          Les bons prestataires,
          <br />
          <span style={{ fontFamily: italiana, color: C.goldDeep }}>le cœur d’un mariage réussi</span>
        </Title>
        <div style={{ opacity: useIn(34, 200, 90) }}>
          <Rings size={126} delay={36} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 2. CARTE DE FRANCE (235) ===================== */
const Counter: React.FC<{ to: number; delay: number; label: string; big?: boolean }> = ({ to, delay, label, big }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const eased = 1 - Math.pow(1 - p, 3);
  const s = useIn(delay - 6, 200, 90);
  return (
    <div style={{ opacity: s, transform: `translateY(${(1 - s) * 18}px)` }}>
      <div style={{ fontFamily: playfair, fontSize: big ? 108 : 58, lineHeight: 1.12, color: C.softBlack, fontWeight: 700 }}>
        {Math.round(to * eased)}
        <span style={{ color: C.goldDeep }}>+</span>
      </div>
      <div
        style={{
          fontFamily: inter,
          fontSize: big ? 18 : 14,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: C.goldDeep,
          marginTop: 8,
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const VMapFrance: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 235], [Z_FRANCE * 1.0, Z_FRANCE * 1.1]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <RealMap map="france" zoom={zoom} cLat={46.7} cLng={3.6} ox={210}>
        {(p) => (
          <>
            {ALL_DOTS.map((d, i) => {
              const q = p(d.la, d.lo);
              return <MapDot key={i} x={q.x} y={q.y} appear={clamp((frame - 6 - (i % 80) * 1.1) / 12)} size={11} />;
            })}
            {FEATURED.slice(0, 7).map((v, i) => {
              const q = p(v.la, v.lo);
              return (
                <MapPin
                  key={v.n}
                  x={q.x}
                  y={q.y}
                  name={v.n}
                  city={v.c}
                  cat={v.k}
                  img={v.img}
                  appear={clamp((frame - 54 - i * 15) / 15)}
                  float={Math.sin((frame + i * 30) * 0.05) * 4}
                  scale={0.9}
                />
              );
            })}
          </>
        )}
      </RealMap>

      <div
        style={{
          position: "absolute",
          left: 74,
          top: 92,
          width: 396,
          padding: "38px 40px",
          borderRadius: 26,
          background: "rgba(255,253,247,.93)",
          border: "1px solid rgba(201,169,97,.5)",
          boxShadow: "0 50px 90px -50px rgba(90,70,32,.6)",
          opacity: useIn(6, 200, 90),
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        <Eyebrow delay={10}>Prestataires sélectionnés</Eyebrow>
        <Counter to={TOTAL} delay={18} label="professionnels" big />
        <div style={{ height: 1, background: "rgba(201,169,97,.4)" }} />
        <Counter to={CITIES} delay={74} label="villes en France" />
        <Counter to={NCATS} delay={118} label="catégories de métiers" />
      </div>

      <Caption
        icon="⌖"
        pre="Toute la France,"
        strong="sur une carte"
        delay={150}
        size={38}
        style={{ position: "absolute", bottom: 62, left: 74 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 3. CATÉGORIES (245) ===================== */
export const VCategories: React.FC = () => {
  const frame = useCurrentFrame();
  const active = Math.max(
    0,
    Math.min(
      CATEGORIES.length - 1,
      Math.floor(
        interpolate(frame, [18, 214], [0, CATEGORIES.length], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      )
    )
  );
  const zoom = interpolate(frame, [0, 245], [Z_FRANCE * 1.14, Z_FRANCE * 1.04]);
  const cat = CATEGORIES[active];
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <RealMap map="france" zoom={zoom} cLat={46.7} cLng={4.9} ox={-190}>
        {(p) => (
          <>
            {ALL_DOTS.map((d, i) => {
              const on = i % CATEGORIES.length === active;
              const q = p(d.la, d.lo);
              return <MapDot key={i} x={q.x} y={q.y} appear={on ? 1 : 0.22} size={on ? 16 : 9} />;
            })}
          </>
        )}
      </RealMap>

      <div
        style={{
          position: "absolute",
          right: 68,
          top: 74,
          width: 640,
          padding: "34px 36px",
          borderRadius: 26,
          background: "rgba(255,253,247,.95)",
          border: "1px solid rgba(201,169,97,.5)",
          boxShadow: "0 50px 100px -50px rgba(90,70,32,.65)",
          opacity: useIn(4, 200, 90),
        }}
      >
        <Eyebrow delay={6}>Filtrer par métier</Eyebrow>
        <div style={{ fontFamily: playfair, fontSize: 42, color: C.softBlack, margin: "14px 0 22px" }}>
          Chaque métier, <span style={{ fontFamily: italiana, color: C.goldDeep }}>ses experts</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 11 }}>
          {CATEGORIES.map((c, i) => {
            const s = useIn(10 + i * 6, 18, 190);
            const on = i === active;
            return (
              <span
                key={c.k}
                style={{
                  fontFamily: inter,
                  fontSize: 18,
                  padding: "12px 20px",
                  borderRadius: 99,
                  opacity: s,
                  transform: `translateY(${(1 - s) * 14}px) scale(${on ? 1.06 : 1})`,
                  background: on ? `linear-gradient(120deg,${C.gold},${C.goldDeep})` : "#fff",
                  color: on ? "#fff" : C.softBlack,
                  border: `1px solid ${on ? "transparent" : "rgba(42,38,32,.14)"}`,
                  boxShadow: on ? "0 16px 30px -16px rgba(184,147,90,.9)" : "0 8px 18px -14px rgba(42,38,32,.6)",
                  whiteSpace: "nowrap",
                }}
              >
                {c.i} {c.k}
                <b style={{ marginLeft: 9, opacity: 0.75, fontWeight: 500 }}>{c.n}</b>
              </span>
            );
          })}
        </div>
      </div>

      {/* badge du métier actif sur la carte */}
      <div
        style={{
          position: "absolute",
          left: 74,
          top: 96,
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 26px",
          borderRadius: 99,
          background: "rgba(255,253,247,.95)",
          border: "1px solid rgba(201,169,97,.55)",
          boxShadow: "0 26px 50px -30px rgba(90,70,32,.7)",
          opacity: useIn(14, 200, 90),
        }}
      >
        <span
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            display: "grid",
            placeItems: "center",
            background: `linear-gradient(140deg,${C.goldLight},${C.goldDeep})`,
            color: "#fff",
            fontSize: 20,
          }}
        >
          {cat.i}
        </span>
        <span>
          <span style={{ display: "block", fontFamily: playfair, fontSize: 27, color: C.softBlack }}>{cat.k}</span>
          <span style={{ display: "block", fontFamily: inter, fontSize: 13, letterSpacing: 2, color: C.goldDeep }}>
            {cat.n} PROS EN FRANCE
          </span>
        </span>
      </div>

      <Caption
        icon="❋"
        pre="Photographes, traiteurs, DJ,"
        strong="lieux d’exception"
        delay={40}
        size={36}
        style={{ position: "absolute", bottom: 58, left: 74 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 4. GÉOLOCALISATION (181) ===================== */
export const VGeo: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 181], [Z_DIJON * 0.9, Z_DIJON * 1.06]);
  const radar = (frame % 44) / 44;
  const me = { lat: 47.2, lng: 5.42 };
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <RealMap map="dijon" zoom={zoom} cLat={47.19} cLng={5.44} ox={-30} oy={30}>
        {(p) => {
          const c = p(me.lat, me.lng);
          const ring = (size: number, style: React.CSSProperties) => (
            <div
              style={{
                position: "absolute",
                left: c.x,
                top: c.y,
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                borderRadius: "50%",
                ...style,
              }}
            />
          );
          return (
            <>
              {ALL_DOTS.map((d, i) => {
                const q = p(d.la, d.lo);
                return <MapDot key={i} x={q.x} y={q.y} appear={0.55} size={8} />;
              })}
              {ring(720, {
                border: "1.4px dashed rgba(184,147,90,.9)",
                background: "rgba(201,169,97,.10)",
                transform: `scale(${interpolate(frame, [6, 44], [0.08, 1], { extrapolateRight: "clamp" })})`,
              })}
              {ring(720, {
                border: `1.4px solid rgba(184,147,90,${0.65 * (1 - radar)})`,
                transform: `scale(${0.15 + radar * 1.05})`,
              })}
              <span
                style={{
                  position: "absolute",
                  left: c.x,
                  top: c.y,
                  width: 16,
                  height: 16,
                  marginLeft: -8,
                  marginTop: -8,
                  borderRadius: 99,
                  background: C.goldDeep,
                  border: "2.5px solid #fff",
                  boxShadow: "0 0 0 7px rgba(201,169,97,.32)",
                }}
              />
              {NEARBY.map((v, i) => {
                const q = p(v.la, v.lo);
                return (
                  <MapPin
                    key={v.n}
                    x={q.x}
                    y={q.y}
                    name={v.n}
                    city={v.c}
                    cat={v.k}
                    img={v.img}
                    appear={clamp((frame - 40 - i * 13) / 14)}
                    float={Math.sin((frame + i * 24) * 0.05) * 4}
                    scale={0.94}
                  />
                );
              })}
            </>
          );
        }}
      </RealMap>

      <div
        style={{
          position: "absolute",
          left: 70,
          top: 78,
          padding: "26px 32px",
          borderRadius: 22,
          background: "rgba(255,253,247,.95)",
          border: "1px solid rgba(201,169,97,.5)",
          boxShadow: "0 40px 80px -46px rgba(90,70,32,.6)",
          opacity: useIn(4, 200, 90),
        }}
      >
        <Eyebrow delay={8}>Autour de moi</Eyebrow>
        <div style={{ fontFamily: playfair, fontSize: 46, color: C.softBlack, marginTop: 12, maxWidth: 520 }}>
          Activez votre <span style={{ fontFamily: italiana, color: C.goldDeep }}>position</span>
        </div>
        <div style={{ fontFamily: inter, fontSize: 18, color: "rgba(42,38,32,.66)", marginTop: 10, maxWidth: 460 }}>
          La carte révèle les prestataires les plus proches de votre lieu de réception.
        </div>
      </div>

      <Caption
        icon="⌖"
        pre="Les prestataires"
        strong="près de vous"
        delay={40}
        size={36}
        style={{ position: "absolute", bottom: 58, left: 70 }}
      />
    </AbsoluteFill>
  );
};

/* ===================== 5. FICHE PRESTATAIRE (189) ===================== */
export const VProfile: React.FC = () => {
  const frame = useCurrentFrame();
  const card = useIn(2, 20, 120);
  const cover = HERO.imgs[0];
  const gallery = HERO.imgs.slice(1);
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Sparkles count={14} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 70, flexDirection: "row" }}>
        <div
          style={{
            width: 640,
            borderRadius: 26,
            overflow: "hidden",
            background: "#fff",
            boxShadow: "0 70px 130px -60px rgba(42,38,32,.7)",
            border: "1px solid rgba(201,169,97,.4)",
            opacity: card,
            transform: `translateY(${(1 - card) * 50}px) scale(${0.94 + card * 0.06})`,
          }}
        >
          <div style={{ height: 270, overflow: "hidden", position: "relative" }}>
            {cover ? (
              <Img
                src={staticFile(cover)}
                style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.05 + frame * 0.0006})` }}
              />
            ) : null}
            <span
              style={{
                position: "absolute",
                top: 18,
                left: 18,
                fontFamily: inter,
                fontSize: 13,
                letterSpacing: 2,
                textTransform: "uppercase",
                background: "rgba(255,255,255,.94)",
                color: C.goldDeep,
                padding: "7px 14px",
                borderRadius: 99,
              }}
            >
              {HERO.k}
            </span>
          </div>
          <div style={{ padding: "24px 32px 32px" }}>
            <div style={{ fontFamily: playfair, fontSize: 40, color: C.softBlack }}>{HERO.n}</div>
            <div style={{ fontFamily: inter, fontSize: 16, color: "rgba(42,38,32,.6)", marginTop: 6 }}>
              {HERO.c} · {HERO.k}
            </div>
            <div style={{ marginTop: 10, color: C.gold, fontSize: 23, letterSpacing: 4, opacity: useIn(14, 200, 90) }}>
              {"★".repeat(Math.min(5, HERO.sat || 5))}
            </div>
            <div style={{ display: "flex", gap: 11, marginTop: 20, flexWrap: "wrap" }}>
              {[`☎ ${HERO.tel}`, `↗ ${HERO.web}`].map((t, i) => {
                const b = useIn(20 + i * 8, 18, 190);
                return (
                  <span
                    key={t}
                    style={{
                      fontFamily: inter,
                      fontSize: 16,
                      padding: "12px 20px",
                      borderRadius: 99,
                      opacity: b,
                      transform: `translateY(${(1 - b) * 12}px)`,
                      background: i === 0 ? `linear-gradient(120deg,${C.gold},${C.goldDeep})` : "#FBF7EE",
                      color: i === 0 ? "#fff" : C.softBlack,
                      border: "1px solid rgba(201,169,97,.4)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t}
                  </span>
                );
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(1, gallery.length)},1fr)`, gap: 10, marginTop: 22 }}>
              {gallery.map((p, i) => {
                const b = useIn(32 + i * 8, 18, 190);
                return (
                  <span
                    key={p}
                    style={{ height: 118, borderRadius: 12, overflow: "hidden", opacity: b, transform: `scale(${0.86 + b * 0.14})` }}
                  >
                    <Img src={staticFile(p)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ width: 540, display: "flex", flexDirection: "column", gap: 20 }}>
          <Eyebrow delay={8}>Fiche complète</Eyebrow>
          <Title delay={12} size={62}>
            Photos, portfolio,
            <br />
            <span style={{ fontFamily: italiana, color: C.goldDeep }}>contact direct</span>
          </Title>
          <div style={{ fontFamily: inter, fontSize: 21, lineHeight: 1.55, color: "rgba(42,38,32,.72)", opacity: useIn(26, 200, 90) }}>
            {HERO.desc}
          </div>
          <div
            style={{
              fontFamily: inter,
              fontSize: 15,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.goldDeep,
              opacity: useIn(40, 200, 90),
            }}
          >
            Réalisations · Avis · Coordonnées vérifiées
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 6. FAVORIS & ÉTAPES (195) ===================== */
const STEPS = [
  { t: "Favori", i: "♥" },
  { t: "Contacté", i: "☎" },
  { t: "Devis reçu", i: "✉" },
  { t: "Devis validé", i: "✓" },
  { t: "Confirmé", i: "★" },
];

export const VSteps: React.FC = () => {
  const frame = useCurrentFrame();
  const prog = interpolate(frame, [14, 120], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <IvoryBg />
      <Sparkles count={16} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 46 }}>
        <div style={{ textAlign: "center" }}>
          <Eyebrow delay={2}>Mes prestataires</Eyebrow>
          <Title delay={6} size={66} style={{ marginTop: 14 }}>
            Ajoutez vos favoris, <span style={{ fontFamily: italiana, color: C.goldDeep }}>suivez chaque étape</span>
          </Title>
        </div>

        <div style={{ position: "relative", display: "flex", gap: 26, alignItems: "stretch" }}>
          <span style={{ position: "absolute", left: 70, right: 70, top: 92, height: 3, background: "rgba(201,169,97,.28)" }} />
          <span
            style={{
              position: "absolute",
              left: 70,
              top: 92,
              height: 3,
              width: `calc((100% - 140px) * ${prog})`,
              background: `linear-gradient(90deg,${C.gold},${C.goldDeep})`,
            }}
          />
          {STEPS.map((s, i) => {
            const a = useIn(8 + i * 8, 18, 180);
            const done = prog > (i + 0.5) / STEPS.length;
            return (
              <div
                key={s.t}
                style={{
                  width: 250,
                  padding: "34px 26px",
                  borderRadius: 22,
                  background: "#fff",
                  border: `1.5px solid ${done ? C.gold : "rgba(42,38,32,.10)"}`,
                  boxShadow: done ? "0 30px 60px -34px rgba(184,147,90,.9)" : "0 20px 44px -34px rgba(42,38,32,.7)",
                  opacity: a,
                  transform: `translateY(${(1 - a) * 30}px) scale(${done ? 1.03 : 1})`,
                  textAlign: "center",
                  zIndex: 2,
                }}
              >
                <span
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 99,
                    display: "grid",
                    placeItems: "center",
                    margin: "0 auto",
                    background: done ? `linear-gradient(140deg,${C.gold},${C.goldDeep})` : "#F6F1E6",
                    color: done ? "#fff" : C.goldDeep,
                    fontSize: 26,
                  }}
                >
                  {s.i}
                </span>
                <div style={{ fontFamily: playfair, fontSize: 26, color: C.softBlack, marginTop: 16 }}>{s.t}</div>
                <div style={{ fontFamily: inter, fontSize: 14, color: "rgba(42,38,32,.5)", marginTop: 6 }}>Étape {i + 1}/5</div>
              </div>
            );
          })}
        </div>

        <Caption icon="◆" pre="Tout est réuni," strong="au même endroit" delay={56} size={36} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ===================== 7. CTA (321) ===================== */
export const VCta: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.5 + Math.sin(frame * 0.05) * 0.5;
  const sweep = interpolate(frame, [30, 110], [-40, 140], { extrapolateRight: "clamp" });
  const chips = [
    { i: "✦", t: "Mode démo gratuit", s: "Testez la plateforme en 1 clic" },
    { i: "◆", t: "Tout-en-un", s: "Budget, invités, plan de table, prestataires" },
    { i: "☎", t: "Prestataire ?", s: "Inscrivez-vous gratuitement à l’annuaire" },
  ];
  return (
    <AbsoluteFill>
      <IvoryBg />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 34%, rgba(201,169,97,${0.16 + glow * 0.16}), transparent 55%), radial-gradient(circle at ${
            30 + Math.sin(frame * 0.014) * 18
          }% 88%, rgba(228,211,163,.4), transparent 55%)`,
        }}
      />
      {[0, 1, 2].map((i) => {
        const p = ((frame + i * 46) % 138) / 138;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: "34%",
              width: 520,
              height: 520,
              marginLeft: -260,
              marginTop: -260,
              borderRadius: "50%",
              border: `1.5px solid rgba(184,147,90,${0.35 * (1 - p)})`,
              transform: `scale(${0.4 + p * 1.5})`,
            }}
          />
        );
      })}
      <Sparkles count={26} color={C.goldDeep} />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 22 }}>
        <Logo width={420} delay={2} />
        <div
          style={{
            opacity: useIn(16, 200, 90),
            color: C.goldDeep,
            fontFamily: inter,
            fontSize: 16,
            letterSpacing: 8,
            textTransform: "uppercase",
          }}
        >
          {TOTAL}+ prestataires · {CITIES} villes
        </div>

        <div
          style={{
            position: "relative",
            overflow: "hidden",
            marginTop: 6,
            textAlign: "center",
            fontFamily: playfair,
            fontSize: 58,
            color: C.softBlack,
            lineHeight: 1.16,
            maxWidth: 1320,
            opacity: useIn(24, 22, 130),
            transform: `translateY(${(1 - useIn(24, 22, 130)) * 26}px)`,
          }}
        >
          Testez <span style={{ fontFamily: italiana, color: C.goldDeep }}>Noces de Cana</span> en mode démo,
          <br />
          la plateforme tout-en-un de votre mariage
          <span
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${sweep}%`,
              width: "22%",
              background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.75), rgba(255,255,255,0))",
              transform: "skewX(-14deg)",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: 18, marginTop: 22 }}>
          {chips.map((c, i) => {
            const b = useIn(58 + i * 10, 18, 170);
            return (
              <div
                key={c.t}
                style={{
                  width: 350,
                  padding: "24px 26px",
                  borderRadius: 20,
                  background: "rgba(255,255,255,.94)",
                  border: "1px solid rgba(201,169,97,.5)",
                  boxShadow: "0 34px 70px -40px rgba(90,70,32,.55)",
                  opacity: b,
                  transform: `translateY(${(1 - b) * 34}px) scale(${0.94 + b * 0.06})`,
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-start",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    width: 44,
                    height: 44,
                    flex: "0 0 44px",
                    borderRadius: 12,
                    display: "grid",
                    placeItems: "center",
                    background: `linear-gradient(140deg,${C.goldLight},${C.goldDeep})`,
                    color: "#fff",
                    fontSize: 20,
                  }}
                >
                  {c.i}
                </span>
                <span>
                  <span style={{ display: "block", fontFamily: playfair, fontSize: 25, color: C.softBlack }}>{c.t}</span>
                  <span
                    style={{
                      display: "block",
                      fontFamily: inter,
                      fontSize: 15,
                      color: "rgba(42,38,32,.62)",
                      marginTop: 5,
                      lineHeight: 1.4,
                    }}
                  >
                    {c.s}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: 26,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "19px 44px",
            borderRadius: 99,
            background: `linear-gradient(120deg,${C.gold},${C.goldDeep})`,
            color: "#fff",
            fontFamily: inter,
            fontWeight: 700,
            fontSize: 25,
            letterSpacing: 1,
            boxShadow: `0 26px 60px -26px rgba(184,147,90,${0.6 + glow * 0.4})`,
            opacity: useIn(96, 200, 90),
            transform: `scale(${1 + Math.sin(frame * 0.09) * 0.014})`,
          }}
        >
          ✦ Essayer gratuitement
        </div>
        <div
          style={{
            fontFamily: italiana,
            fontSize: 34,
            color: C.goldDeep,
            letterSpacing: 5,
            opacity: useIn(112, 200, 90),
            marginTop: 8,
          }}
        >
          nocesdecana.app
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{ opacity: interpolate(frame, [296, 321], [0, 1], { extrapolateLeft: "clamp" }), background: "#FFFDF7" }}
      />
    </AbsoluteFill>
  );
};
