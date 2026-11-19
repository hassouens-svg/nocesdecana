import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { CalendarPlus, MapPin, Music, VolumeX, Loader2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { WeddingData } from "./types";
import { downloadIcs, msUntil } from "./ics";
import { RsvpNotices } from "@/components/public/RsvpNotices";
import { LinkedPartnerConfirm, useLinkedPartner, confirmLinkedPartner } from "@/components/public/LinkedPartnerConfirm";
import { linkedPartnerStatus, type PartnerChoice } from "@/lib/rsvpLinkedPartner";
import { rsvpPresenceChoices } from "@/lib/rsvpRules";

/* Shared building blocks. Templates restyle them through the --inv-* CSS variables
   or replace any of them with their own version, but must keep the section order. */

export function formatWeddingDate(d: WeddingData, pattern = "EEEE d MMMM yyyy") {
  return d.wedding_date ? format(parseISO(d.wedding_date), pattern, { locale: fr }) : "";
}

/** True inside picker thumbnails: content is shown without scroll-triggered reveals. */
export const InvitationPreviewContext = createContext(false);

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const preview = useContext(InvitationPreviewContext);
  if (preview) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: reduce ? 0.2 : 0.7, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function SectionTitle({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="text-center mb-8">
      {kicker && <div className="text-[10px] uppercase tracking-[0.4em] mb-2" style={{ color: "var(--inv-accent)" }}>{kicker}</div>}
      <h2 className="text-3xl leading-tight" style={{ fontFamily: "var(--inv-heading)" }}>{title}</h2>
    </div>
  );
}

export function CountdownBlock({ data }: { data: WeddingData }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = msUntil(data, now);
  if (ms === null) return null;
  if (ms <= 0) return <p className="text-center text-lg" style={{ fontFamily: "var(--inv-heading)" }}>C'est le grand jour !</p>;
  const s = Math.floor(ms / 1000);
  const parts = [["jours", Math.floor(s / 86400)], ["heures", Math.floor(s / 3600) % 24], ["min", Math.floor(s / 60) % 60], ["sec", s % 60]] as const;
  return (
    <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto" aria-label="Compte à rebours">
      {parts.map(([l, v]) => (
        <div key={l} className="rounded-lg py-3 text-center" style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}>
          <div className="text-2xl tabular-nums" style={{ fontFamily: "var(--inv-heading)" }}>{v}</div>
          <div className="text-[10px] uppercase tracking-widest opacity-80">{l}</div>
        </div>
      ))}
    </div>
  );
}

export function ProgramTimeline({ data }: { data: WeddingData }) {
  if (!data.program.length) return null;
  return (
    <ol className="relative max-w-md mx-auto border-l pl-6 space-y-6" style={{ borderColor: "var(--inv-accent)" }}>
      {data.program.map((p, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[31px] top-1 w-3 h-3 rounded-full" style={{ background: "var(--inv-accent)" }} />
          <div className="text-xs uppercase tracking-widest" style={{ color: "var(--inv-accent)" }}>{p.time}</div>
          <div className="text-lg" style={{ fontFamily: "var(--inv-heading)" }}>{p.title}</div>
          {p.description && <p className="text-sm opacity-75">{p.description}</p>}
        </li>
      ))}
    </ol>
  );
}

export function VenueCards({ data }: { data: WeddingData }) {
  const venues = [["Cérémonie", data.ceremony], ["Réception", data.reception]] as const;
  return (
    <div className="grid gap-4 sm:grid-cols-2 max-w-2xl mx-auto">
      {venues.map(([label, v]) => v && (
        <div key={label} className="rounded-xl p-5 text-center border" style={{ borderColor: "var(--inv-accent)" }}>
          <div className="text-[10px] uppercase tracking-[0.3em]" style={{ color: "var(--inv-accent)" }}>{label}</div>
          <div className="text-xl mt-1" style={{ fontFamily: "var(--inv-heading)" }}>{v.name}</div>
          {v.address && <div className="text-sm opacity-75">{v.address}</div>}
          {v.time && <div className="text-sm mt-1">{v.time}</div>}
          <a href={v.maps_url} target="_blank" rel="noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full text-sm"
            style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}>
            <MapPin className="w-4 h-4" /> Itinéraire
          </a>
        </div>
      ))}
    </div>
  );
}

export function PhotoGallery({ data }: { data: WeddingData }) {
  if (!data.photos.gallery.length) return null;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-2xl mx-auto">
      {data.photos.gallery.map((src, i) => (
        <img key={i} src={src} alt="" loading="lazy" decoding="async" className="w-full aspect-square object-cover rounded-lg" />
      ))}
    </div>
  );
}

export function RsvpForm({ data, preview, renderDone }: { data: WeddingData; preview?: boolean; renderDone?: () => ReactNode }) {
  const [f, setF] = useState({ first: data.guest_name || "", last: "", presence: "", count: 1, diet: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  const input = "w-full min-h-11 rounded-lg border px-3 text-base bg-transparent";
  const rules = data.rsvp_rules;
  // Partner already linked to this guest in the list: the guest may answer for both.
  const linkedPartner = useLinkedPartner(preview ? undefined : data.slug, data.guest_id || null, f.first, f.last);
  const [partnerChoice, setPartnerChoice] = useState<PartnerChoice>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (preview) return;
    if (!f.first.trim() || !f.last.trim() || !f.presence) { setErr("Indiquez votre prénom, votre nom et votre présence."); return; }
    setState("sending"); setErr("");
    const { data: saved, error } = await (supabase as any).rpc("rsvp_upsert_guest", {
      _wedding_id: data.wedding_id, _existing_id: data.guest_id || null,
      _first_name: f.first.trim(), _last_name: f.last.trim(), _email: null, _phone: null,
      _rsvp_status: f.presence, _guest_count: f.presence === "yes" ? (rules?.personalOnly ? 1 : f.count) : 0,
      _starter_choice: null, _main_choice: null, _dessert_choice: null,
      _dietary: rules?.dietary !== false && f.diet.trim() ? [f.diet.trim()] : [], _message: f.message.trim() || null, _rsvp_answers: {},
    });
    if (error) { setState("error"); setErr("L'envoi a échoué, réessayez dans un instant."); return; }
    const savedId = (Array.isArray(saved) ? saved[0] : saved)?.id;
    const partnerStatus = linkedPartnerStatus(f.presence, partnerChoice, linkedPartner);
    if (savedId && partnerStatus) await confirmLinkedPartner(data.wedding_id, savedId, partnerStatus);
    if (savedId) {
      supabase.functions.invoke("notify-rsvp", {
        body: { wedding_id: data.wedding_id, guest_id: savedId, site_url: window.location.origin },
      }).catch(() => {});
    }
    setState("done");
  };
  if (state === "done" && renderDone) return <>{renderDone()}</>;
  if (state === "done") return (
    <div className="text-center py-6"><Check className="w-8 h-8 mx-auto mb-2" style={{ color: "var(--inv-accent)" }} />
      <p style={{ fontFamily: "var(--inv-heading)" }} className="text-xl">Merci, votre réponse est enregistrée !</p></div>
  );
  return (
    <form onSubmit={submit} className="max-w-md mx-auto space-y-3" style={{ borderColor: "var(--inv-accent)" }}>
      {rules && <RsvpNotices notices={rules.notices || []} position="top" accent="var(--inv-accent)" rounded />}
      {data.rsvp_deadline && <p className="text-center text-sm opacity-75">Merci de répondre avant le {format(parseISO(data.rsvp_deadline), "d MMMM yyyy", { locale: fr })}</p>}
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder="Prénom" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} maxLength={100} />
        <input className={input} placeholder="Nom" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} maxLength={100} />
      </div>
      <div className={`grid gap-2 ${rsvpPresenceChoices(rules).length === 2 ? "grid-cols-2" : "grid-cols-3"}`} role="radiogroup" aria-label="Présence">
        {rsvpPresenceChoices(rules).map((v) => [v, v === "yes" ? "Je serai là" : v === "no" ? "Je ne pourrai pas" : "Pas encore sûr·e"]).map(([v, l]) => (
          <button type="button" key={v} onClick={() => setF({ ...f, presence: v })} aria-pressed={f.presence === v}
            className="min-h-11 rounded-lg border text-sm"
            style={f.presence === v ? { background: "var(--inv-primary)", color: "var(--inv-on-primary)", borderColor: "var(--inv-primary)" } : {}}>{l}</button>
        ))}
      </div>
      <LinkedPartnerConfirm presence={f.presence} partner={linkedPartner} value={partnerChoice} onChange={setPartnerChoice}
        accent="var(--inv-accent)" onAccent="var(--inv-on-accent)" rounded />
      {f.presence === "yes" && (
        <>
          {!rules?.personalOnly && (
            <label className="flex items-center justify-between gap-3 text-sm">Nombre de personnes
              <input type="number" min={1} max={20} className={`${input} w-24`} value={f.count} onChange={(e) => setF({ ...f, count: Math.max(1, Math.min(20, +e.target.value || 1)) })} />
            </label>
          )}
          {rules?.dietary !== false && <input className={input} placeholder="Régime alimentaire (végétarien, allergie…)" value={f.diet} onChange={(e) => setF({ ...f, diet: e.target.value })} maxLength={120} />}
        </>
      )}
      <textarea className={`${input} py-2 min-h-24`} placeholder="Un petit mot pour les mariés" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} />
      {rules && <RsvpNotices notices={rules.notices || []} position="bottom" accent="var(--inv-accent)" rounded />}
      {err && <p className="text-sm text-center" role="alert">{err}</p>}
      <button type="submit" disabled={state === "sending"} className="w-full min-h-12 rounded-full text-sm uppercase tracking-widest inline-flex items-center justify-center gap-2"
        style={{ background: "var(--inv-accent)", color: "var(--inv-on-accent)" }}>
        {state === "sending" && <Loader2 className="w-4 h-4 animate-spin" />} Envoyer ma réponse
      </button>
    </form>
  );
}

export function CalendarButton({ data }: { data: WeddingData }) {
  if (!data.wedding_date) return null;
  return (
    <button onClick={() => downloadIcs(data)} className="inline-flex items-center gap-2 min-h-11 px-5 rounded-full border text-sm"
      style={{ borderColor: "currentColor" }}>
      <CalendarPlus className="w-4 h-4" /> Ajouter au calendrier
    </button>
  );
}

/** Music is always OFF by default; the guest turns it on. */
export function MusicToggle({ url, autoplay }: { url?: string; autoplay?: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);
  const touched = useRef(false);
  // With "lecture auto", the music starts on the guest's first tap / key press (never before: browsers forbid it).
  useEffect(() => {
    if (!url || !autoplay) return;
    const start = () => {
      if (touched.current) return; touched.current = true;
      ref.current?.play().then(() => setOn(true)).catch(() => {});
      off();
    };
    const off = () => { window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
    return off;
  }, [url, autoplay]);
  if (!url) return null;
  const toggle = () => {
    touched.current = true;
    const a = ref.current; if (!a) return;
    if (on) { a.pause(); setOn(false); } else a.play().then(() => { setOn(true); setFailed(false); }).catch(() => { setOn(false); setFailed(true); });
  };
  return (
    <>
      <audio ref={ref} src={url} loop preload="metadata" onError={() => setFailed(true)} />
      {failed && <span className="fixed bottom-[4.5rem] left-4 z-[70] max-w-[220px] rounded-md px-3 py-2 text-[12px] shadow-lg" style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}>Musique illisible sur cet appareil</span>}
      <button onClick={toggle} aria-label={on ? "Couper la musique" : "Activer la musique"} aria-pressed={on}
        className="fixed bottom-4 left-4 z-[70] w-12 h-12 rounded-full shadow-lg flex items-center justify-center"
        style={{ background: "var(--inv-primary)", color: "var(--inv-on-primary)" }}>
        {on ? <Music className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
      </button>
    </>
  );
}
