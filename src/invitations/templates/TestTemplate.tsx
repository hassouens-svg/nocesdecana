import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { TemplateProps } from "../types";
import {
  CalendarButton, CountdownBlock, formatWeddingDate, MusicToggle, PhotoGallery,
  ProgramTimeline, Reveal, RsvpForm, SectionTitle, VenueCards,
} from "../sections";

/** Simple reference template: shows the mandatory section order. Not a final design. */
export default function TestTemplate({ data, preview, demo }: TemplateProps) {
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState(!!preview);
  const names = `${data.bride_name} & ${data.groom_name}`;
  const section = "px-5 py-14";

  return (
    <div className="min-h-screen" style={{ background: "var(--inv-secondary)", color: "var(--inv-on-secondary)", fontFamily: "var(--inv-body)" }}>
      {/* 1. Opening screen */}
      <AnimatePresence>
        {!opened && (
          <motion.button
            key="opening"
            onClick={() => setOpened(true)}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 text-center px-6"
            style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.08 }}
            transition={{ duration: reduce ? 0.2 : 0.8 }}
          >
            {data.guest_name && <span className="text-sm opacity-80">Cher·e {data.guest_name},</span>}
            <span className="text-4xl" style={{ fontFamily: "var(--inv-heading)" }}>{names}</span>
            <span className="text-xs uppercase tracking-[0.4em] opacity-80">Touchez pour ouvrir</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* 2. Hero */}
      <header className="min-h-[85svh] flex flex-col items-center justify-center text-center px-5 py-16 gap-4">
        {data.photos.main && <img src={data.photos.main} alt={names} className="w-40 h-40 rounded-full object-cover" fetchPriority="high" />}
        <h1 className="text-5xl leading-tight" style={{ fontFamily: "var(--inv-heading)" }}>{data.bride_name}<br /><span style={{ color: "var(--inv-accent)" }}>&</span><br />{data.groom_name}</h1>
        <p className="uppercase tracking-[0.3em] text-xs">{formatWeddingDate(data)}</p>
      </header>

      {/* 3. Countdown */}
      <section className={section}><Reveal><SectionTitle kicker="Jour J" title="Plus que…" /><CountdownBlock data={data} /></Reveal></section>

      {/* 4. Message */}
      <section className={section}>
        <Reveal className="max-w-md mx-auto text-center space-y-4">
          {data.guest_name && <p style={{ fontFamily: "var(--inv-heading)" }} className="text-xl">Cher·e {data.guest_name},</p>}
          <p className="leading-relaxed whitespace-pre-wrap">{data.invitation_message}</p>
          {data.quote && <blockquote className="italic opacity-80">« {data.quote} »</blockquote>}
          {data.dress_code && <p className="text-sm"><strong>Dress code :</strong> {data.dress_code}</p>}
        </Reveal>
      </section>

      {/* 5. Programme */}
      {data.program.length > 0 && <section className={section}><Reveal><SectionTitle kicker="Programme" title="La journée" /><ProgramTimeline data={data} /></Reveal></section>}

      {/* 6. Venues */}
      {(data.ceremony || data.reception) && <section className={section}><Reveal><SectionTitle kicker="Lieux" title="Où nous retrouver" /><VenueCards data={data} /></Reveal></section>}

      {/* 7. Gallery */}
      {data.photos.gallery.length > 0 && <section className={section}><Reveal><SectionTitle kicker="Galerie" title="Nos moments" /><PhotoGallery data={data} /></Reveal></section>}

      {/* 8. RSVP */}
      <section className={section}><Reveal><SectionTitle kicker="RSVP" title="Serez-vous des nôtres ?" /><RsvpForm data={data} preview={preview || demo} /></Reveal></section>

      {/* 9. Footer */}
      <footer className="px-5 py-12 text-center space-y-4" style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}>
        <p className="text-2xl" style={{ fontFamily: "var(--inv-heading)" }}>{names}</p>
        <CalendarButton data={data} />
      </footer>

      {!preview && <MusicToggle url={data.music_url} />}
    </div>
  );
}
