import { useEffect, useRef, useState } from "react";
import { LuxuryEnvelope, envelopeInitials, envelopeNames } from "@/components/public/LuxuryEnvelope";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { getInvitationTemplate } from "@/invitations/registry";
import { InvitationRenderer } from "@/invitations/InvitationRenderer";
import { lovusThemeOverrides, toWeddingData } from "@/invitations/mapWedding";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, Music, Play, Pause, MapPin, Mail, Heart, Calendar } from "lucide-react";
import logoNDC from "@/assets/logo-noces-de-cana.png";
import { withSiteNames } from "@/lib/envelope";

type Chapter = { id: string; title: string; date?: string; text: string; photo_url?: string };

export default function InvitationV2Page() {
  const { slug } = useParams<{ slug: string }>();
  const [wedding, setWedding] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [searchParams] = useSearchParams();
  const guestToken = searchParams.get("guest");
  const [guest, setGuest] = useState<{ id: string; first_name: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data } = await (supabase as any).rpc("get_public_wedding", { _slug: slug }) as { data: any };
      if (guestToken) {
        const { data: g } = await (supabase as any).rpc("invitation_guest_by_token", { _slug: slug, _token: guestToken });
        const row = Array.isArray(g) ? g[0] : g;
        if (row) setGuest(row);
      }
      setWedding(withSiteNames(data));
      setLoading(false);
    })();
  }, [slug, guestToken]);

  const newTemplate = getInvitationTemplate((wedding as any)?.invitation_template);
  useEffect(() => {
    if (wedding && newTemplate) document.title = `Invitation au mariage de ${wedding.partner1_name} & ${wedding.partner2_name}`;
  });

  useEffect(() => {
    if (!wedding) return;
    document.title = `${wedding.partner1_name} & ${wedding.partner2_name} — Invitation`;
  }, [wedding]);

  // Start the music once the envelope has finished opening (the audio element lives on the open page).
  useEffect(() => {
    if (!opened || !wedding?.music_enabled || !wedding?.music_url || wedding?.music_autoplay === false) return;
    const t = window.setTimeout(() => {
      audioRef.current?.play().then(() => setPlaying(true)).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [opened, wedding]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  if (!loading && wedding && newTemplate) {
    return <InvitationRenderer template={newTemplate} data={toWeddingData(wedding, guest)} themeOverrides={lovusThemeOverrides(wedding)} />;
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  }
  if (!wedding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory text-center p-6">
        <div>
          <div className="display text-2xl">Invitation introuvable</div>
          <Link to="/" className="mt-4 inline-block text-sm underline text-gold-dark">Retour</Link>
        </div>
      </div>
    );
  }

  const accent = wedding.accent_color || wedding.primary_color || "#C9A96E";
  const bg = wedding.background_color || "#FBF6EC";
  const text = wedding.text_color || "#1A1A1A";
  const paper = wedding.envelope_paper_color || "#FFFDF8";
  const flap = wedding.envelope_flap_color || "#E8DFC7";
  const seal = wedding.envelope_seal_color || accent;
  const monogram = wedding.envelope_monogram || `${(wedding.partner1_name||"?")[0]}&${(wedding.partner2_name||"?")[0]}`;
  const chapters: Chapter[] = Array.isArray(wedding.story_chapters) ? wedding.story_chapters : [];
  const dateStr = wedding.wedding_date ? format(parseISO(wedding.wedding_date), "EEEE d MMMM yyyy", { locale: fr }) : "";

  /* ---------------- Envelope (closed) ---------------- */
  const envelopeIntro = opened ? null : (
      <LuxuryEnvelope
        color={flap}
        paper={paper}
        initials={envelopeInitials(wedding.partner1_name, wedding.partner2_name, wedding.envelope_monogram)}
        names={envelopeNames(wedding.partner1_name, wedding.partner2_name, wedding.envelope_names)}
        date={dateStr || undefined}
        message={wedding.envelope_message}
        cardImage={wedding.envelope_card_image_url}
        reveal={wedding.envelope_reveal}
        fadeOut
        onOpened={() => setOpened(true)}
      />
  );

  /* ---------------- Open page ---------------- */
  return (
    <div className="min-h-screen" style={{ backgroundColor: bg, color: text }}>
      {envelopeIntro}
      {wedding.music_enabled && wedding.music_url && (
        <>
          <audio ref={audioRef} src={wedding.music_url} loop={wedding.music_loop ?? true} preload="auto" />
          <button onClick={togglePlay}
            className="fixed bottom-5 right-5 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-lg backdrop-blur"
            style={{ backgroundColor: accent, color: bg }}
            aria-label={playing ? "Pause musique" : "Lecture musique"}>
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
          </button>
        </>
      )}

      {/* HERO */}
      <section className="min-h-[90vh] flex flex-col items-center justify-center text-center px-6 py-20 animate-fade-in">
        <div className="text-[10px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Nous nous marions</div>
        <h1 className="italiana text-5xl md:text-8xl leading-none">{wedding.partner1_name}</h1>
        <div className="italiana text-3xl md:text-5xl my-3 opacity-60">&</div>
        <h1 className="italiana text-5xl md:text-8xl leading-none">{wedding.partner2_name}</h1>
        <div className="w-16 h-px my-8" style={{ backgroundColor: accent }} />
        <div className="text-sm md:text-base uppercase tracking-[0.35em]">{dateStr}</div>
        {wedding.couple_photo_url && (
          <img src={wedding.couple_photo_url} alt="" className="mt-12 w-full max-w-xl rounded-sm shadow-xl object-cover aspect-[4/3]" />
        )}
        {wedding.welcome_message && (
          <p className="mt-10 max-w-xl text-sm md:text-base italic opacity-80 leading-relaxed">{wedding.welcome_message}</p>
        )}
      </section>

      {/* STORY */}
      {chapters.length > 0 && (
        <section className="py-20 px-6 max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="text-[10px] uppercase tracking-[0.5em] mb-3" style={{ color: accent }}>Notre histoire</div>
            <h2 className="italiana text-4xl md:text-5xl">Chapitres d'une vie à deux</h2>
          </div>
          <div className="space-y-16">
            {chapters.map((c, i) => (
              <div key={c.id} className={`grid md:grid-cols-2 gap-8 items-center ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
                {c.photo_url ? (
                  <img src={c.photo_url} alt={c.title} className="w-full aspect-[4/3] object-cover rounded-sm shadow-lg" />
                ) : (
                  <div className="aspect-[4/3] flex items-center justify-center" style={{ backgroundColor: accent + "15" }}>
                    <Heart className="w-10 h-10" style={{ color: accent }} />
                  </div>
                )}
                <div>
                  {c.date && <div className="text-[10px] uppercase tracking-[0.4em] mb-2" style={{ color: accent }}>{c.date}</div>}
                  <h3 className="italiana text-3xl mb-4">{c.title}</h3>
                  <p className="text-sm md:text-base leading-relaxed opacity-85 whitespace-pre-wrap">{c.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MAIRIE */}
      {(wedding.mairie_location || wedding.mairie_address) && (
        <section className="py-16 px-6 max-w-3xl mx-auto text-center border-t" style={{ borderColor: accent + "33" }}>
          <Calendar className="w-6 h-6 mx-auto mb-3" style={{ color: accent }} />
          <div className="text-[10px] uppercase tracking-[0.5em] mb-3" style={{ color: accent }}>Cérémonie civile</div>
          <h2 className="italiana text-3xl md:text-4xl mb-6">À la mairie</h2>
          {wedding.mairie_image_url && (
            <img src={wedding.mairie_image_url} alt="" className="mx-auto mb-6 w-full max-w-md rounded-sm aspect-[16/9] object-cover" />
          )}
          <div className="space-y-1 text-sm">
            {wedding.mairie_location && <div className="font-medium">{wedding.mairie_location}</div>}
            {wedding.mairie_address && <div className="opacity-75">{wedding.mairie_address}</div>}
            {(wedding.mairie_date || wedding.mairie_time) && (
              <div className="mt-3 uppercase tracking-[0.3em] text-xs">
                {wedding.mairie_date && format(parseISO(wedding.mairie_date), "d MMM yyyy", { locale: fr })}
                {wedding.mairie_time && ` · ${wedding.mairie_time}`}
              </div>
            )}
          </div>
          {wedding.mairie_message && <p className="mt-4 text-sm italic opacity-80 max-w-md mx-auto">{wedding.mairie_message}</p>}
          {wedding.mairie_gps && (
            <a href={wedding.mairie_gps} target="_blank" rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] underline" style={{ color: accent }}>
              <MapPin className="w-3 h-3" /> Itinéraire
            </a>
          )}
        </section>
      )}

      {/* CEREMONY + RECEPTION */}
      <section className="py-16 px-6 max-w-4xl mx-auto grid md:grid-cols-2 gap-10 border-t" style={{ borderColor: accent + "33" }}>
        {wedding.ceremony_location && (
          <VenueCard
            title="Cérémonie religieuse"
            location={wedding.ceremony_location}
            address={wedding.ceremony_address}
            time={wedding.ceremony_time}
            gps={wedding.ceremony_gps}
            parking={wedding.ceremony_parking}
            message={wedding.ceremony_message}
            accent={accent}
          />
        )}
        {wedding.reception_location && (
          <VenueCard
            title="Réception"
            location={wedding.reception_location}
            address={wedding.reception_address}
            time={wedding.reception_time}
            gps={wedding.reception_gps}
            parking={wedding.reception_parking}
            message={wedding.reception_message}
            accent={accent}
          />
        )}
      </section>

      {/* RSVP */}
      <section className="py-16 px-6 text-center border-t" style={{ borderColor: accent + "33" }}>
        <Mail className="w-6 h-6 mx-auto mb-3" style={{ color: accent }} />
        <h2 className="italiana text-3xl md:text-4xl mb-2">Confirmez votre présence</h2>
        <p className="text-sm opacity-75 mb-6">Votre présence est le plus beau des cadeaux.</p>
        <Link to={`/${wedding.slug}/rsvp`}
          className="inline-block px-10 py-4 text-xs uppercase tracking-[0.35em]"
          style={{ backgroundColor: accent, color: bg }}>
          Répondre à l'invitation
        </Link>
      </section>

      <footer className="py-8 text-center text-[10px] uppercase tracking-[0.4em] opacity-50">
        <Link to={`/${wedding.slug}`} className="hover:underline">Voir la page classique</Link>
      </footer>
    </div>
  );
}

function VenueCard({ title, location, address, time, gps, parking, message, accent }: any) {
  return (
    <div className="text-center">
      <div className="text-[10px] uppercase tracking-[0.5em] mb-3" style={{ color: accent }}>{title}</div>
      <h3 className="italiana text-2xl md:text-3xl mb-4">{location}</h3>
      {address && <div className="text-sm opacity-75">{address}</div>}
      {time && <div className="mt-2 uppercase tracking-[0.3em] text-xs">{time}</div>}
      {parking && <div className="mt-3 text-xs opacity-70">Parking : {parking}</div>}
      {message && <p className="mt-3 text-sm italic opacity-80">{message}</p>}
      {gps && (
        <a href={gps} target="_blank" rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] underline" style={{ color: accent }}>
          <MapPin className="w-3 h-3" /> Itinéraire
        </a>
      )}
    </div>
  );
}
