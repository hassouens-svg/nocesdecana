import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Countdown } from "@/components/Countdown";
import { Loader2, MapPin, Heart, Mail, Calendar, Clock, Gift, Lock } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

const WeddingPage = () => {
  const { slug } = useParams();
  const [wedding, setWedding] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [pwd, setPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [photos, setPhotos] = useState<any[]>([]);
  const [guestbook, setGuestbook] = useState<any[]>([]);
  const [gbName, setGbName] = useState("");
  const [gbMsg, setGbMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    supabase.from("weddings").select("*").eq("slug", slug).maybeSingle().then(({ data }) => {
      setWedding(data);
      setLoading(false);
      if (data && !data.page_password) setUnlocked(true);
    });
  }, [slug]);

  useEffect(() => {
    if (!wedding || !unlocked) return;
    supabase.from("gallery_photos").select("*").eq("wedding_id", wedding.id).eq("is_approved", true).order("uploaded_at", { ascending: false }).then(({ data }) => setPhotos(data || []));
    supabase.from("guestbook_entries").select("*").eq("wedding_id", wedding.id).eq("is_approved", true).order("created_at", { ascending: false }).then(({ data }) => setGuestbook(data || []));
  }, [wedding, unlocked]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  if (!wedding) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ivory text-center px-6">
      <div className="display text-3xl mb-3">Page introuvable</div>
      <p className="text-foreground/60 mb-6">Cette page de mariage n'existe pas ou a été supprimée.</p>
      <Link to="/" className="text-gold-dark underline">Retour à l'accueil</Link>
    </div>
  );

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gradient-ivory flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-background p-10 shadow-soft text-center">
          <Lock className="w-8 h-8 text-gold-dark mx-auto mb-4" />
          <h1 className="display text-3xl mb-2">Page protégée</h1>
          <p className="text-foreground/60 mb-6 text-sm">Un mot de passe est nécessaire pour accéder à cette page.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (pwd === wedding.page_password) setUnlocked(true); else setPwdError("Mot de passe incorrect"); }}>
            <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 mb-3 focus:outline-none" placeholder="Mot de passe" />
            {pwdError && <div className="text-xs text-destructive mb-3">{pwdError}</div>}
            <button type="submit" className="w-full py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all">Entrer</button>
          </form>
        </div>
      </div>
    );
  }

  const primary = wedding.primary_color || "#9CAF88";
  const accent = wedding.primary_color || "#C9A96E";
  const sections = wedding.sections_enabled || {};
  const weddingDate = wedding.wedding_date ? parseISO(wedding.wedding_date) : null;
  const rsvpDeadline = wedding.rsvp_deadline ? parseISO(wedding.rsvp_deadline) : null;
  const dateLabel = weddingDate ? format(weddingDate, "EEEE d MMMM yyyy", { locale: fr }) : "";

  // Multi-phase countdown logic
  let countdownLabel = "";
  let countdownTarget = weddingDate;
  if (weddingDate) {
    if (rsvpDeadline && new Date() < rsvpDeadline) {
      countdownLabel = "Plus que… pour confirmer votre présence";
      countdownTarget = rsvpDeadline;
    } else {
      countdownLabel = "Plus que… avant le grand jour !";
    }
  }

  const submitGuestbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gbName || !gbMsg) return;
    const { error } = await supabase.from("guestbook_entries").insert({ wedding_id: wedding.id, name: gbName, message: gbMsg });
    if (!error) {
      setGbName(""); setGbMsg("");
      alert("Merci ! Votre message sera publié après validation.");
    }
  };

  return (
    <div className="min-h-screen bg-ivory" style={{ "--wedding-primary": primary, "--wedding-accent": accent } as any}>
      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center" style={{ backgroundColor: wedding.secondary_color || "#F5F1E8" }}>
        {wedding.couple_photo_url && (
          <div className="absolute inset-0">
            <img src={wedding.couple_photo_url} alt="Couple" className="w-full h-full object-cover opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ivory/80" />
          </div>
        )}
        <div className="relative z-10 text-center px-6 py-20 animate-fade-up">
          <div className="text-xs uppercase tracking-[0.4em] mb-6" style={{ color: accent }}>Save the Date</div>
          <h1 className="display text-5xl md:text-8xl lg:text-9xl text-soft-black mb-2">{wedding.partner1_name}</h1>
          <div className="italiana text-3xl md:text-5xl my-4" style={{ color: accent }}>&</div>
          <h1 className="display text-5xl md:text-8xl lg:text-9xl text-soft-black mb-8">{wedding.partner2_name}</h1>
          <div className="w-16 h-px mx-auto my-8" style={{ backgroundColor: accent }} />
          <div className="display text-xl md:text-2xl text-foreground/80 capitalize">{dateLabel}</div>
          {countdownTarget && (
            <div className="mt-12">
              <div className="text-xs uppercase tracking-widest text-foreground/60 mb-4">{countdownLabel}</div>
              <Countdown date={countdownTarget} />
            </div>
          )}
          <Link to={`/${wedding.slug}/rsvp`} className="inline-block mt-12 px-10 py-4 text-sm tracking-widest uppercase text-ivory transition-all hover:opacity-90" style={{ backgroundColor: primary }}>
            Confirmer ma présence
          </Link>
        </div>
      </section>

      {/* OUR STORY */}
      {sections.story !== false && (
        <Section title="Notre histoire">
          <div className="prose prose-lg mx-auto text-center text-foreground/80">
            <p>{wedding.story_text || wedding.welcome_message || "Une rencontre, des regards, des promesses. Et bientôt, le grand oui."}</p>
          </div>
        </Section>
      )}

      {/* DETAILS */}
      {sections.details !== false && (
        <Section title="Le mariage" bg="secondary">
          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            <Card title="La cérémonie" icon={Heart} primary={primary}>
              {weddingDate && <Detail icon={Calendar} text={dateLabel} />}
              {wedding.ceremony_time && <Detail icon={Clock} text={wedding.ceremony_time} />}
              {wedding.ceremony_location && <Detail icon={MapPin} text={wedding.ceremony_location} />}
            </Card>
            <Card title="La réception" icon={Gift} primary={primary}>
              {wedding.reception_time && <Detail icon={Clock} text={wedding.reception_time} />}
              {wedding.reception_location && <Detail icon={MapPin} text={wedding.reception_location} />}
            </Card>
          </div>
          {wedding.ceremony_location && (
            <div className="mt-12 max-w-3xl mx-auto aspect-video">
              <iframe
                title="Carte"
                className="w-full h-full"
                src={`https://www.google.com/maps?q=${encodeURIComponent(wedding.ceremony_location)}&output=embed`}
                loading="lazy"
              />
            </div>
          )}
        </Section>
      )}

      {/* PROGRAM */}
      {sections.program !== false && (
        <Section title="Le programme">
          <ol className="max-w-2xl mx-auto space-y-8">
            {[
              { time: wedding.ceremony_time || "15h00", title: "Cérémonie", desc: "L'instant le plus important." },
              { time: "16h30", title: "Cocktail", desc: "Bulles & embrassades." },
              { time: wedding.reception_time || "19h30", title: "Dîner", desc: "Une table à la hauteur de l'événement." },
              { time: "22h00", title: "Soirée dansante", desc: "Jusqu'au bout de la nuit." },
            ].map((item, i) => (
              <li key={i} className="flex gap-6">
                <div className="display text-2xl shrink-0 w-20" style={{ color: accent }}>{item.time}</div>
                <div className="flex-1 border-l pl-6 pb-6" style={{ borderColor: accent }}>
                  <div className="display text-xl mb-1">{item.title}</div>
                  <div className="text-sm text-foreground/60">{item.desc}</div>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {/* GALLERY */}
      {sections.gallery !== false && photos.length > 0 && (
        <Section title="Galerie" bg="secondary">
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 max-w-5xl mx-auto">
            {photos.map((p) => {
              const url = supabase.storage.from("gallery").getPublicUrl(p.storage_path).data.publicUrl;
              return <img key={p.id} src={url} alt="" className="w-full mb-4 break-inside-avoid" loading="lazy" />;
            })}
          </div>
        </Section>
      )}

      {/* DONATION */}
      {sections.donation && wedding.donation_url && (
        <Section title="Un cadeau">
          <div className="max-w-xl mx-auto text-center">
            <Gift className="w-10 h-10 mx-auto mb-6" style={{ color: accent }} strokeWidth={1.2} />
            <p className="text-foreground/80 text-lg mb-8 leading-relaxed">
              {wedding.donation_text || "Votre présence est notre plus beau cadeau. Si vous souhaitez participer à notre voyage…"}
            </p>
            <a href={wedding.donation_url} target="_blank" rel="noopener noreferrer" className="inline-block px-10 py-4 text-sm tracking-widest uppercase text-ivory transition-all hover:opacity-90" style={{ backgroundColor: primary }}>
              {wedding.donation_button_label || "Faire un cadeau"}
            </a>
          </div>
        </Section>
      )}

      {/* GUESTBOOK */}
      {sections.guestbook !== false && (
        <Section title="Livre d'or" bg="secondary">
          <div className="max-w-2xl mx-auto">
            <form onSubmit={submitGuestbook} className="bg-background p-8 mb-12 space-y-4 shadow-soft">
              <input value={gbName} onChange={(e) => setGbName(e.target.value)} placeholder="Votre prénom" required className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
              <textarea value={gbMsg} onChange={(e) => setGbMsg(e.target.value)} placeholder="Un mot pour les mariés…" required rows={4} className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
              <button type="submit" className="w-full py-3 text-sm tracking-widest uppercase text-ivory" style={{ backgroundColor: primary }}>Envoyer mon message</button>
            </form>
            {guestbook.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                {guestbook.map((g) => (
                  <div key={g.id} className="bg-background p-6">
                    <p className="italic text-foreground/80 leading-relaxed mb-3">"{g.message}"</p>
                    <div className="text-xs uppercase tracking-widest" style={{ color: accent }}>{g.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Section>
      )}

      {/* Floating RSVP */}
      <Link to={`/${wedding.slug}/rsvp`} className="md:hidden fixed bottom-4 right-4 z-50 px-6 py-3 text-xs tracking-widest uppercase text-ivory shadow-elegant" style={{ backgroundColor: primary }}>
        <Mail className="w-4 h-4 inline mr-2" /> RSVP
      </Link>

      {/* Footer */}
      <footer className="py-12 text-center border-t border-border">
        <div className="italiana text-2xl mb-2">{wedding.partner1_name} & {wedding.partner2_name}</div>
        <div className="text-xs uppercase tracking-widest text-foreground/50">{dateLabel}</div>
        {wedding.plan === "free" && (
          <div className="mt-6 text-xs text-foreground/40">Propulsé par <Link to="/" className="text-gold-dark hover:underline">Éternelle</Link></div>
        )}
      </footer>
    </div>
  );
};

const Section = ({ title, children, bg = "background" }: { title: string; children: React.ReactNode; bg?: "background" | "secondary" }) => (
  <section className={`py-20 md:py-28 ${bg === "secondary" ? "bg-secondary/40" : "bg-background"}`}>
    <div className="container-editorial">
      <h2 className="display text-3xl md:text-5xl text-center text-soft-black mb-4">{title}</h2>
      <div className="gold-divider" />
      <div className="mt-12">{children}</div>
    </div>
  </section>
);

const Card = ({ title, icon: Icon, children, primary }: any) => (
  <div className="bg-background p-8 text-center shadow-soft">
    <Icon className="w-8 h-8 mx-auto mb-4" style={{ color: primary }} strokeWidth={1.2} />
    <h3 className="display text-2xl mb-6">{title}</h3>
    <div className="space-y-3">{children}</div>
  </div>
);

const Detail = ({ icon: Icon, text }: any) => (
  <div className="flex items-center justify-center gap-2 text-foreground/70">
    <Icon className="w-4 h-4 text-gold-dark" />
    <span className="text-sm">{text}</span>
  </div>
);

export default WeddingPage;
