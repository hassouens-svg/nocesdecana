import { useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import type { TplProps } from "./PublicTemplates";

/**
 * Premium standalone templates — each has its own complete layout.
 * Adapted from the user-provided designs (Ivory Elegance, Midnight Garden, Blush Moderne)
 * and wired to the real wedding data (partners, date, venue, program, gallery, RSVP, music).
 */

function useCountdown(targetISO?: string | null) {
  const [c, setC] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    if (!targetISO) return;
    const target = new Date(targetISO).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setC({ d: 0, h: 0, m: 0, s: 0 }); return; }
      setC({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetISO]);
  return c;
}

const pad = (n: number) => String(n).padStart(2, "0");

function dateLabel(d?: string | null) {
  if (!d) return "";
  try { return format(parseISO(d), "EEEE d MMMM yyyy", { locale: fr }); } catch { return d; }
}

function MusicBtn({ url, color, bg }: { url?: string | null; color: string; bg: string }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLAudioElement>(null);
  if (!url) return null;
  return (
    <>
      <audio ref={ref} loop preload="none" src={url} />
      <button
        onClick={() => { if (!ref.current) return; if (playing) { ref.current.pause(); setPlaying(false); } else { ref.current.play(); setPlaying(true); } }}
        style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 50,
          background: bg, border: `1px solid ${color}`, borderRadius: 999,
          padding: "0.6rem 1.1rem", cursor: "pointer", color, fontSize: "0.65rem",
          letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 300, backdropFilter: "blur(6px)",
        }}
      >
        {playing ? "⏸ Pause" : "♫ Musique"}
      </button>
    </>
  );
}

function programItems(wedding: any) {
  return (wedding.program_items || []) as Array<{ time?: string; title?: string; description?: string; location?: string; image_url?: string }>;
}

function galleryUrls(props: TplProps): string[] {
  return (props.photos || []).slice(0, 9).map((p: any) => props.storageBase(p.url || p.path));
}

function heroUrl(wedding: any) {
  return wedding.hero_image_url || wedding.cover_image_url || wedding.story_image_url || null;
}

/* ───────────────────────────  IVORY ELEGANCE  ─────────────────────────── */
function IvoryElegance(props: TplProps) {
  const { wedding } = props;
  const cd = useCountdown(wedding.wedding_date);
  const colors = {
    bg: "#F9F6F0", primary: wedding.primary_color || "#C8A97A",
    dark: "#2B1F14", light: "#FFFDF9", muted: "#9A8B7A", divider: "#E2D8CC",
  };
  const hero = heroUrl(wedding);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300&family=Jost:wght@200;300;400&display=swap');
        @keyframes fadeUpIE { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
        .ie-img:hover { transform:scale(1.06); }
        @media(max-width:768px){.ie-lieu{grid-template-columns:1fr!important;}.ie-gallery{grid-template-columns:1fr 1fr!important;}}
      `}</style>
      <div style={{ fontFamily: "'Jost',sans-serif", background: colors.bg, color: colors.dark, overflowX: "hidden" }}>
        {/* HERO */}
        <section style={{
          height: "100svh", minHeight: 600, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          textAlign: "center",
          background: hero
            ? `linear-gradient(rgba(30,20,10,0.45),rgba(30,20,10,0.55)), url('${hero}') center/cover no-repeat`
            : `linear-gradient(135deg, ${colors.dark}, ${colors.primary})`,
        }}>
          <div style={{ animation: "fadeUpIE 1.4s ease both", padding: "2rem" }}>
            <p style={{ fontWeight: 200, fontSize: "0.7rem", letterSpacing: "0.45em", textTransform: "uppercase", color: colors.primary, marginBottom: "1.8rem" }}>
              {wedding.welcome_message || "Nous avons l'honneur de vous inviter"}
            </p>
            <h1 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(3.5rem,10vw,8rem)", color: "#FFFDF9", lineHeight: 1, letterSpacing: "0.02em", margin: 0 }}>
              {wedding.partner1_name}
              <span style={{ display: "block", fontStyle: "italic", color: colors.primary, fontSize: "clamp(2.5rem,7vw,5.5rem)", margin: "0.15em 0" }}>&</span>
              {wedding.partner2_name}
            </h1>
            <p style={{ fontWeight: 200, fontSize: "0.78rem", letterSpacing: "0.35em", textTransform: "uppercase", color: "rgba(255,253,249,0.78)", marginTop: "1.8rem" }}>
              {dateLabel(wedding.wedding_date)} {wedding.ceremony_location ? `· ${wedding.ceremony_location}` : ""}
            </p>
          </div>
        </section>

        {/* COUNTDOWN */}
        {wedding.wedding_date && (
          <section style={{ background: colors.light, padding: "4.5rem 2rem", borderTop: `1px solid ${colors.divider}`, borderBottom: `1px solid ${colors.divider}`, textAlign: "center" }}>
            <p style={{ fontWeight: 200, fontSize: "0.68rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary, marginBottom: "2.5rem" }}>Compte à rebours</p>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", gap: "clamp(1.5rem,5vw,4rem)", flexWrap: "wrap" }}>
              {([["d", "Jours"], ["h", "Heures"], ["m", "Minutes"], ["s", "Secondes"]] as const).map(([k, label]) => (
                <div key={k} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(3rem,8vw,5.5rem)", fontWeight: 300, lineHeight: 1, color: colors.dark }}>{pad(cd[k])}</span>
                  <span style={{ fontSize: "0.62rem", letterSpacing: "0.3em", textTransform: "uppercase", color: colors.muted, fontWeight: 200, marginTop: "0.4rem" }}>{label}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* HISTOIRE */}
        {(wedding.story_text || wedding.welcome_message) && (
          <section style={{ padding: "5rem 2rem", maxWidth: 720, margin: "0 auto", textAlign: "center" }}>
            <span style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary }}>Notre Histoire</span>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(2rem,5vw,3.5rem)", fontStyle: "italic", marginTop: "0.9rem" }}>Comment tout a commencé…</h2>
            <div style={{ width: 55, height: 1, background: colors.primary, margin: "1.4rem auto", opacity: 0.6 }} />
            <p style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(1.05rem,2.2vw,1.25rem)", fontWeight: 300, color: colors.muted, lineHeight: 1.95 }}>
              {wedding.story_text || wedding.welcome_message}
            </p>
          </section>
        )}

        {/* GALERIE */}
        {gallery.length > 0 && (
          <section style={{ padding: "0 clamp(1rem,4vw,4rem) 5rem", maxWidth: 1200, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: "2rem" }}>
              <span style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary }}>Galerie</span>
            </div>
            <div className="ie-gallery" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
              {gallery.map((src, i) => (
                <div key={i} style={{ aspectRatio: "3/4", overflow: "hidden" }}>
                  <img src={src} alt="" loading="lazy" className="ie-img" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .5s ease" }} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PROGRAMME */}
        {program.length > 0 && (
          <section style={{ background: colors.dark, color: colors.light, padding: "5rem 2rem" }}>
            <div style={{ textAlign: "center" }}>
              <span style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary }}>La Journée</span>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontWeight: 300, fontSize: "clamp(2rem,5vw,3.5rem)", fontStyle: "italic", color: colors.light, marginTop: "0.9rem" }}>Programme du Jour</h2>
              <div style={{ width: 55, height: 1, background: colors.primary, margin: "1.4rem auto", opacity: 0.6 }} />
            </div>
            <div style={{ maxWidth: 560, margin: "3rem auto 0" }}>
              {program.map((it, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1px 1fr", gap: "0 1.5rem", paddingBottom: i < program.length - 1 ? "2.5rem" : 0 }}>
                  <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.3rem", fontWeight: 300, color: colors.primary, textAlign: "right", paddingTop: "0.1rem" }}>{it.time}</div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ width: 9, height: 9, borderRadius: 999, background: colors.primary, marginTop: "0.4rem" }} />
                    {i < program.length - 1 && <div style={{ flex: 1, width: 1, background: "rgba(200,169,122,0.25)", marginTop: 4 }} />}
                  </div>
                  <div>
                    <p style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.15rem", marginBottom: "0.2rem" }}>{it.title}</p>
                    <p style={{ fontSize: "0.78rem", fontWeight: 200, color: "rgba(255,253,249,0.55)", letterSpacing: "0.06em" }}>{it.description || it.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LIEU */}
        {(wedding.reception_location || wedding.ceremony_location) && (
          <section className="ie-lieu" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 500 }}>
            <div style={{ background: hero ? `url('${hero}') center/cover no-repeat` : colors.divider }} />
            <div style={{ background: colors.light, display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)" }}>
              <span style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary }}>Le Lieu</span>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "clamp(1.8rem,3.5vw,2.8rem)", fontWeight: 300, fontStyle: "italic", lineHeight: 1.2, marginTop: "0.6rem", marginBottom: "1rem" }}>
                {wedding.reception_location || wedding.ceremony_location}
              </h2>
              <p style={{ fontSize: "0.78rem", fontWeight: 300, letterSpacing: "0.18em", textTransform: "uppercase", color: colors.muted, lineHeight: 2, marginBottom: "2rem" }}>
                {wedding.reception_address || wedding.ceremony_address}
              </p>
              {(wedding.reception_address || wedding.ceremony_address) && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.72rem", letterSpacing: "0.25em", textTransform: "uppercase", color: colors.primary, textDecoration: "none", border: `1px solid ${colors.primary}`, padding: "0.85rem 2rem", width: "fit-content" }}>
                  📍 Voir sur la carte
                </a>
              )}
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer style={{ background: colors.dark, color: "rgba(255,253,249,0.45)", textAlign: "center", padding: "3rem 2rem", fontSize: "0.68rem", fontWeight: 200, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          <p style={{ fontFamily: "'Cormorant Garamond',serif", fontStyle: "italic", fontSize: "2rem", fontWeight: 300, color: colors.primary, letterSpacing: "0.06em", textTransform: "none", marginBottom: "1rem" }}>
            {wedding.partner1_name} & {wedding.partner2_name}
          </p>
          <p>{dateLabel(wedding.wedding_date)}</p>
        </footer>

        <MusicBtn url={wedding.music_url} color={colors.primary} bg="rgba(0,0,0,0.45)" />
      </div>
    </>
  );
}

/* ───────────────────────────  MIDNIGHT GARDEN  ─────────────────────────── */
function MidnightGarden(props: TplProps) {
  const { wedding } = props;
  const cd = useCountdown(wedding.wedding_date);
  const colors = {
    bg: "#0E1512", card: "#141E1A", primary: "#A8785A",
    light: "#EDE8DF", muted: "#7A8C7E", divider: "#1E2E28",
    gold: wedding.primary_color || "#C9A96E",
  };
  const hero = heroUrl(wedding);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Raleway:wght@200;300;400&display=swap');
        @keyframes fadeInMG{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
        .mg-img:hover{transform:scale(1.05)}
        @media(max-width:768px){.mg-lieu{grid-template-columns:1fr!important;}.mg-gallery{grid-template-columns:1fr 1fr!important;}}
      `}</style>
      <div style={{ fontFamily: "'Raleway',sans-serif", background: colors.bg, color: colors.light, overflowX: "hidden", minHeight: "100vh" }}>
        {/* HERO */}
        <section style={{
          height: "100svh", minHeight: 600, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center",
          background: hero ? `linear-gradient(rgba(14,21,18,0.3),rgba(14,21,18,0.78)), url('${hero}') center/cover no-repeat` : `linear-gradient(135deg, ${colors.bg}, ${colors.card})`,
        }}>
          <div style={{ animation: "fadeInMG 1.6s ease both", padding: "2rem" }}>
            <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.45em", textTransform: "uppercase", color: colors.muted, margin: "1.5rem 0 1rem" }}>
              {wedding.welcome_message || "Avec tout leur amour, ils vous convient à"}
            </p>
            <h1 style={{ fontFamily: "'Playfair Display',serif", fontWeight: 400, fontSize: "clamp(3rem,10vw,7.5rem)", color: colors.light, lineHeight: 1, letterSpacing: "0.02em" }}>
              {wedding.partner1_name}
              <span style={{ display: "block", fontStyle: "italic", color: colors.gold, fontSize: "clamp(2rem,6vw,4.5rem)", fontWeight: 400, margin: "0.1em 0" }}>&</span>
              {wedding.partner2_name}
            </h1>
            <p style={{ marginTop: "1.5rem", fontWeight: 200, fontSize: "0.72rem", letterSpacing: "0.35em", textTransform: "uppercase", color: "rgba(237,232,223,0.7)" }}>
              {dateLabel(wedding.wedding_date)}
            </p>
          </div>
        </section>

        {/* COUNTDOWN */}
        {wedding.wedding_date && (
          <section style={{ background: colors.card, padding: "4.5rem 2rem", borderTop: `1px solid ${colors.divider}`, textAlign: "center" }}>
            <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.muted, marginBottom: "2rem" }}>Le grand jour dans</p>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", gap: "clamp(1rem,4vw,3.5rem)", flexWrap: "wrap" }}>
              {([["d", "Jours"], ["h", "Heures"], ["m", "Minutes"], ["s", "Secondes"]] as const).map(([k, label]) => (
                <div key={k} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(2.5rem,7vw,5rem)", fontWeight: 400, lineHeight: 1, color: colors.light }}>{pad(cd[k])}</span>
                  <span style={{ fontSize: "0.6rem", letterSpacing: "0.3em", textTransform: "uppercase", color: colors.muted, fontWeight: 200 }}>{label}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* HISTOIRE */}
        {(wedding.story_text || wedding.welcome_message) && (
          <section style={{ padding: "5rem 2rem", maxWidth: 720, margin: "0 auto", textAlign: "center" }}>
            <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.muted, marginBottom: "1rem" }}>Notre Histoire</p>
            <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(1.8rem,4vw,3rem)", fontWeight: 400, fontStyle: "italic", color: colors.light, marginBottom: "1.5rem" }}>Une rencontre inoubliable</h2>
            <div style={{ width: 55, height: 1, background: colors.gold, margin: "0 auto 2.5rem", opacity: 0.5 }} />
            <p style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(1.05rem,2.2vw,1.25rem)", fontWeight: 400, color: "rgba(237,232,223,0.7)", lineHeight: 2 }}>
              {wedding.story_text || wedding.welcome_message}
            </p>
          </section>
        )}

        {/* GALERIE */}
        {gallery.length > 0 && (
          <section style={{ padding: "0 clamp(1rem,3vw,3rem) 5rem" }}>
            <div className="mg-gallery" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, maxWidth: 1100, margin: "0 auto" }}>
              {gallery.map((src, i) => (
                <div key={i} style={{ aspectRatio: i % 5 === 1 ? "2/3" : "3/4", overflow: "hidden" }}>
                  <img src={src} alt="" loading="lazy" className="mg-img" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .6s ease" }} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PROGRAMME */}
        {program.length > 0 && (
          <section style={{ background: colors.card, padding: "5rem 2rem", borderTop: `1px solid ${colors.divider}` }}>
            <div style={{ textAlign: "center", marginBottom: "3rem" }}>
              <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.muted, marginBottom: "1rem" }}>La Journée</p>
              <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(1.8rem,4vw,3rem)", fontWeight: 400, fontStyle: "italic", color: colors.light }}>Programme du Jour</h2>
              <div style={{ width: 55, height: 1, background: colors.gold, margin: "1.2rem auto 0", opacity: 0.5 }} />
            </div>
            <div style={{ maxWidth: 560, margin: "0 auto" }}>
              {program.map((it, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1px 1fr", gap: "0 1.5rem", paddingBottom: i < program.length - 1 ? "2.5rem" : 0 }}>
                  <div style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.2rem", fontStyle: "italic", color: colors.gold, textAlign: "right", paddingTop: "0.1rem" }}>{it.time}</div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ width: 8, height: 8, borderRadius: 999, background: colors.gold, marginTop: "0.4rem" }} />
                    {i < program.length - 1 && <div style={{ flex: 1, width: 1, background: "rgba(201,169,110,0.2)", marginTop: 4 }} />}
                  </div>
                  <div style={{ paddingTop: "0.05rem" }}>
                    <p style={{ fontFamily: "'Playfair Display',serif", fontSize: "1.1rem", color: colors.light, marginBottom: "0.2rem" }}>{it.title}</p>
                    <p style={{ fontSize: "0.75rem", fontWeight: 200, color: colors.muted, letterSpacing: "0.05em" }}>{it.description || it.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LIEU */}
        {(wedding.reception_location || wedding.ceremony_location) && (
          <section className="mg-lieu" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 520 }}>
            <div style={{ background: hero ? `url('${hero}') center/cover no-repeat` : colors.divider }} />
            <div style={{ background: colors.card, display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)", borderLeft: `1px solid ${colors.divider}` }}>
              <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.muted, marginBottom: "0.8rem" }}>Le Lieu</p>
              <h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: "clamp(1.7rem,3.5vw,2.7rem)", fontWeight: 400, fontStyle: "italic", color: colors.light, lineHeight: 1.25, marginBottom: "1.2rem" }}>
                {wedding.reception_location || wedding.ceremony_location}
              </h2>
              <p style={{ fontSize: "0.76rem", fontWeight: 200, letterSpacing: "0.18em", textTransform: "uppercase", color: colors.muted, lineHeight: 2, marginBottom: "2rem" }}>
                {wedding.reception_address || wedding.ceremony_address}
              </p>
              {(wedding.reception_address || wedding.ceremony_address) && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", color: colors.gold, textDecoration: "none", border: `1px solid ${colors.gold}`, padding: "0.85rem 2rem", width: "fit-content" }}>
                  📍 Voir sur la carte
                </a>
              )}
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer style={{ background: colors.card, borderTop: `1px solid ${colors.divider}`, color: "rgba(237,232,223,0.4)", textAlign: "center", padding: "3rem 2rem", fontSize: "0.65rem", fontWeight: 200, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          <p style={{ fontFamily: "'Playfair Display',serif", fontStyle: "italic", fontSize: "1.8rem", fontWeight: 400, color: colors.gold, letterSpacing: "0.06em", textTransform: "none", marginBottom: "1rem" }}>
            {wedding.partner1_name} & {wedding.partner2_name}
          </p>
          <p>{dateLabel(wedding.wedding_date)}</p>
        </footer>

        <MusicBtn url={wedding.music_url} color={colors.gold} bg="rgba(14,21,18,0.85)" />
      </div>
    </>
  );
}

/* ───────────────────────────  BLUSH MODERNE  ─────────────────────────── */
function BlushModerne(props: TplProps) {
  const { wedding } = props;
  const cd = useCountdown(wedding.wedding_date);
  const colors = {
    bg: "#FAF7F4", primary: wedding.primary_color || "#C4866A",
    dark: "#1E1E1E", card: "#FFFFFF", muted: "#9A8F88",
    blush: "#F0DDD5", charcoal: "#2E2E2E", divider: "#EAE3DD", accent: "#8B5E52",
  };
  const hero = heroUrl(wedding);
  const gallery = galleryUrls(props);
  const program = programItems(wedding);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@200;300;400&display=swap');
        @keyframes fadeUpBM{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideInBM{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}}
        .bm-img:hover{transform:scale(1.05)}
        @media(max-width:768px){.bm-split{flex-direction:column!important;}.bm-lieu{grid-template-columns:1fr!important;}.bm-gallery{grid-template-columns:1fr!important;}}
      `}</style>
      <div style={{ fontFamily: "'DM Sans',sans-serif", background: colors.bg, color: colors.dark, overflowX: "hidden" }}>
        {/* HERO SPLIT */}
        <section className="bm-split" style={{ display: "flex", height: "100svh", minHeight: 600 }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", padding: "5rem clamp(2rem,6vw,5rem) 4rem", background: colors.blush, position: "relative", overflow: "hidden" }}>
            <svg style={{ position: "absolute", top: 0, right: 0, opacity: 0.12 }} width="240" height="240" viewBox="0 0 200 200">
              <circle cx="200" cy="0" r="160" fill="none" stroke={colors.primary} strokeWidth="1" />
              <circle cx="200" cy="0" r="110" fill="none" stroke={colors.primary} strokeWidth="0.5" />
              <circle cx="200" cy="0" r="60" fill="none" stroke={colors.primary} strokeWidth="0.5" />
            </svg>
            <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary, marginBottom: "2rem", animation: "slideInBM 1s ease both" }}>
              Mariage · {dateLabel(wedding.wedding_date)}
            </p>
            <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(3rem,7vw,6rem)", fontWeight: 400, lineHeight: 1.05, color: colors.charcoal, animation: "fadeUpBM 1.2s ease 0.2s both" }}>
              {wedding.partner1_name}<br />
              <span style={{ fontStyle: "italic", color: colors.primary }}>& {wedding.partner2_name}</span>
            </h1>
            {wedding.ceremony_location && (
              <p style={{ marginTop: "1.5rem", fontWeight: 200, fontSize: "0.78rem", letterSpacing: "0.2em", color: colors.muted, textTransform: "uppercase", animation: "fadeUpBM 1.2s ease 0.4s both" }}>
                {wedding.ceremony_location}
              </p>
            )}
            <div style={{ display: "flex", gap: "1rem", marginTop: "2.5rem", animation: "fadeUpBM 1.2s ease 0.6s both" }}>
              <a href={`/${wedding.slug}/rsvp`} style={{ padding: "0.9rem 2rem", background: colors.primary, color: "#fff", textDecoration: "none", fontSize: "0.7rem", fontWeight: 300, letterSpacing: "0.25em", textTransform: "uppercase" }}>RSVP</a>
            </div>
          </div>
          <div style={{ flex: 1.3, overflow: "hidden", background: hero ? `url('${hero}') center/cover no-repeat` : `linear-gradient(135deg, ${colors.primary}, ${colors.accent})` }} />
        </section>

        {/* COUNTDOWN */}
        {wedding.wedding_date && (
          <section style={{ background: colors.card, padding: "3.5rem 2rem", display: "flex", justifyContent: "center", borderBottom: `1px solid ${colors.divider}`, flexWrap: "wrap" }}>
            {([["d", "Jours"], ["h", "Heures"], ["m", "Minutes"], ["s", "Secondes"]] as const).map(([k, label], i) => (
              <div key={k} style={{ flex: "1 0 auto", maxWidth: 160, textAlign: "center", padding: "1.5rem 1rem", borderRight: i < 3 ? `1px solid ${colors.divider}` : "none" }}>
                <span style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(2.5rem,6vw,4rem)", color: colors.dark, display: "block", lineHeight: 1 }}>{pad(cd[k])}</span>
                <span style={{ fontSize: "0.6rem", fontWeight: 200, letterSpacing: "0.3em", textTransform: "uppercase", color: colors.muted, marginTop: "0.5rem", display: "block" }}>{label}</span>
              </div>
            ))}
          </section>
        )}

        {/* HISTOIRE */}
        {(wedding.story_text || wedding.welcome_message) && (
          <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 520 }} className="bm-lieu">
            <div style={{ overflow: "hidden", background: hero ? `url('${hero}') center/cover no-repeat` : colors.blush }} />
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)", background: colors.bg }}>
              <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary, marginBottom: "1rem" }}>Notre Histoire</p>
              <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(1.8rem,4vw,3rem)", fontWeight: 400, color: colors.charcoal, lineHeight: 1.2, marginBottom: "1.5rem" }}>
                Deux âmes,<br /><em>une seule aventure</em>
              </h2>
              <div style={{ width: 40, height: 2, background: colors.primary, marginBottom: "1.5rem" }} />
              <p style={{ fontWeight: 300, fontSize: "0.95rem", color: colors.muted, lineHeight: 1.9 }}>
                {wedding.story_text || wedding.welcome_message}
              </p>
              {wedding.dress_code && (
                <p style={{ marginTop: "1.2rem", fontSize: "0.72rem", letterSpacing: "0.15em", color: colors.muted, fontWeight: 200 }}>👗 {wedding.dress_code}</p>
              )}
            </div>
          </section>
        )}

        {/* GALERIE */}
        {gallery.length > 0 && (
          <section style={{ padding: "4rem clamp(1rem,3vw,3rem)" }}>
            <div className="bm-gallery" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, maxWidth: 1100, margin: "0 auto" }}>
              {gallery.map((src, i) => (
                <div key={i} style={{ aspectRatio: "4/5", overflow: "hidden" }}>
                  <img src={src} alt="" loading="lazy" className="bm-img" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .5s ease" }} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PROGRAMME — cards */}
        {program.length > 0 && (
          <section style={{ padding: "5rem 2rem", background: colors.card, borderTop: `1px solid ${colors.divider}` }}>
            <div style={{ textAlign: "center", marginBottom: "3rem" }}>
              <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary, marginBottom: "0.8rem" }}>Déroulé</p>
              <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(1.8rem,4vw,2.8rem)", color: colors.charcoal }}>Programme du Grand Jour</h2>
            </div>
            <div style={{ maxWidth: 800, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
              {program.map((it, i) => (
                <div key={i} style={{ background: colors.bg, border: `1px solid ${colors.divider}`, padding: "1.5rem 1rem", textAlign: "center", transition: "all .3s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = colors.primary; (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = colors.divider; (e.currentTarget as HTMLDivElement).style.transform = "none"; }}>
                  <p style={{ fontFamily: "'DM Serif Display',serif", fontSize: "1.4rem", color: colors.primary, marginBottom: "0.4rem" }}>{it.time}</p>
                  <p style={{ fontSize: "0.85rem", fontWeight: 400, color: colors.charcoal, marginBottom: "0.25rem" }}>{it.title}</p>
                  <p style={{ fontSize: "0.7rem", fontWeight: 200, color: colors.muted, letterSpacing: "0.05em" }}>{it.description || it.location}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LIEU */}
        {(wedding.reception_location || wedding.ceremony_location) && (
          <section className="bm-lieu" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 480 }}>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "clamp(2.5rem,6vw,5rem)", background: colors.charcoal, color: colors.bg }}>
              <p style={{ fontWeight: 200, fontSize: "0.65rem", letterSpacing: "0.4em", textTransform: "uppercase", color: colors.primary, marginBottom: "0.8rem" }}>Le Lieu</p>
              <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(1.7rem,3.5vw,2.7rem)", fontWeight: 400, lineHeight: 1.2, marginBottom: "1.2rem" }}>
                {wedding.reception_location || wedding.ceremony_location}
              </h2>
              <p style={{ fontSize: "0.78rem", fontWeight: 200, letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(250,247,244,0.55)", lineHeight: 2, marginBottom: "2rem" }}>
                {wedding.reception_address || wedding.ceremony_address}
              </p>
              {(wedding.reception_address || wedding.ceremony_address) && (
                <a href={`https://maps.google.com/?q=${encodeURIComponent(wedding.reception_address || wedding.ceremony_address)}`} target="_blank" rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: colors.primary, textDecoration: "none", border: `1px solid ${colors.primary}`, padding: "0.85rem 2rem", width: "fit-content" }}>
                  📍 Voir sur la carte
                </a>
              )}
            </div>
            <div style={{ overflow: "hidden", background: hero ? `url('${hero}') center/cover no-repeat` : colors.blush }} />
          </section>
        )}

        {/* FOOTER */}
        <footer style={{ background: colors.charcoal, color: "rgba(250,247,244,0.4)", textAlign: "center", padding: "3rem 2rem", fontSize: "0.65rem", fontWeight: 200, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          <p style={{ fontFamily: "'DM Serif Display',serif", fontStyle: "italic", fontSize: "1.8rem", fontWeight: 400, color: colors.primary, letterSpacing: "0.04em", textTransform: "none", marginBottom: "1rem" }}>
            {wedding.partner1_name} & {wedding.partner2_name}
          </p>
          <p>{dateLabel(wedding.wedding_date)}</p>
        </footer>

        <MusicBtn url={wedding.music_url} color={colors.primary} bg="rgba(255,255,255,0.85)" />
      </div>
    </>
  );
}

export function PremiumStandalone(props: TplProps) {
  const id = props.wedding.template_id;
  if (id === "midnight-garden") return <MidnightGarden {...props} />;
  if (id === "blush-moderne")   return <BlushModerne {...props} />;
  return <IvoryElegance {...props} />;
}
