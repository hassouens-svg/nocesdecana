import { useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import {
  Heart, Sparkles, CalendarClock, Phone, Mail, Loader2, Check,
  Compass, ClipboardList, Music, ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import heroImg from "@/assets/hero-wedding.jpg";

const SLOTS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

const OFFERS = [
  {
    icon: Compass,
    title: "Échange découverte",
    price: "Gratuit",
    desc: "30 minutes pour parler de votre projet, vos envies et vos questions. Sans aucun engagement.",
  },
  {
    icon: ClipboardList,
    title: "Accompagnement partiel",
    price: "Sur devis",
    desc: "Nous reprenons les points qui vous préoccupent : budget, prestataires, plan de table, rétroplanning.",
  },
  {
    icon: Music,
    title: "Coordination du Jour J",
    price: "Sur devis",
    desc: "Une présence discrète et experte le jour J pour orchestrer chaque instant pendant que vous profitez.",
  },
];

const TeamPage = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const minDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const submit = async () => {
    const fn = firstName.trim();
    const ln = lastName.trim();
    const em = email.trim();
    if (!fn || !ln) return toast.error("Merci d'indiquer votre prénom et votre nom.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return toast.error("Merci d'indiquer une adresse email valide.");
    if (!date) return toast.error("Choisissez une date souhaitée.");
    if (!slot) return toast.error("Choisissez un créneau horaire.");

    setSending(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({
          kind: "call_request",
          first_name: fn,
          last_name: ln,
          email: em,
          phone: phone.trim(),
          preferred_date: date,
          preferred_slot: slot,
          message: message.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || "Erreur lors de l'envoi");
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      toast.error(e.message || "Impossible d'envoyer la demande");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden pt-28 md:pt-36 pb-16 md:pb-20">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative">
          <div className="animate-fade-up">
            <div className="eyebrow mb-4">✦ L'équipe Noces de Cana</div>
            <h1 className="display text-4xl md:text-6xl text-soft-black leading-[1.08] mb-6">
              Des organisateurs passionnés,<br />
              <em className="italiana font-normal text-gold-dark">à vos côtés.</em>
            </h1>
            <p className="text-base md:text-lg text-foreground/70 max-w-xl mb-8 leading-relaxed">
              Derrière Noces de Cana se cache une équipe d'organisation de mariage forte de
              nombreuses années d'expérience. Cérémonies intimes ou grandes réceptions,
              nous avons orchestré des dizaines de mariages — et nous mettons ce savoir-faire
              au service de votre histoire.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a href="#reserver" className="px-8 py-4 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold tracking-wide hover:shadow-gold transition-all text-center">
                Réserver un échange gratuit
              </a>
              <Link to="/inscription" className="px-8 py-4 rounded-full border border-soft-black/20 text-soft-black text-sm tracking-wide hover:border-gold-dark hover:text-gold-dark transition-all text-center">
                Découvrir la plateforme
              </Link>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="rounded-[2rem] overflow-hidden shadow-elegant">
              <img src={heroImg} alt="Mariage orchestré par l'équipe Noces de Cana" className="w-full h-[420px] object-cover" loading="lazy" />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white border border-border rounded-2xl shadow-soft px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gold/15 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-gold-dark" />
                </div>
                <div>
                  <div className="text-soft-black font-semibold text-sm">Échange gratuit</div>
                  <div className="text-xs text-foreground/60">Sans engagement, en visio ou par téléphone</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHIFFRES */}
      <section className="py-14 bg-white border-y border-border/60">
        <div className="container-editorial grid grid-cols-3 gap-6 text-center">
          {[
            { n: "10+", l: "années d'expérience" },
            { n: "150+", l: "mariages orchestrés" },
            { n: "100%", l: "de couples sereins" },
          ].map((s) => (
            <div key={s.l}>
              <div className="display text-3xl md:text-5xl text-gold-dark mb-1">{s.n}</div>
              <div className="text-xs md:text-sm text-foreground/60 uppercase tracking-widest">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* QUI SOMMES-NOUS */}
      <section className="py-20 md:py-24">
        <div className="container-editorial max-w-3xl text-center">
          <div className="eyebrow mb-4">✦ Qui sommes-nous ?</div>
          <h2 className="display text-3xl md:text-5xl text-soft-black mb-8">Une équipe, une mission : votre sérénité</h2>
          <p className="text-foreground/75 leading-relaxed mb-5">
            Nous sommes des organisateurs et organisatrices de mariage qui ont choisi de rester dans l'ombre
            pour laisser toute la lumière à vos moments. Coordinatrice du Jour J, experte en rétroplanning,
            négociatrice de prestataires, scénographe d'ambiances : chacun apporte sa spécialité,
            avec une exigence commune — que vous n'ayez qu'une seule chose à faire : profiter.
          </p>
          <p className="text-foreground/75 leading-relaxed">
            Noces de Cana est née de ce constat simple : les meilleurs outils numériques et l'accompagnement
            humain ne s'opposent pas, ils se complètent. La plateforme organise, l'équipe sécurise.
          </p>
        </div>
      </section>

      {/* OFFRES */}
      <section className="py-20 md:py-24 bg-white border-y border-border/60">
        <div className="container-editorial">
          <div className="text-center mb-12">
            <div className="eyebrow mb-4">✦ Notre accompagnement</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black">Trois façons de vous aider</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {OFFERS.map((o) => (
              <div key={o.title} className="bg-ivory border border-border rounded-2xl p-8 hover:shadow-soft transition-shadow flex flex-col">
                <div className="w-12 h-12 rounded-full bg-gold/15 flex items-center justify-center mb-5">
                  <o.icon className="w-6 h-6 text-gold-dark" strokeWidth={1.8} />
                </div>
                <div className="flex items-baseline justify-between gap-3 mb-3">
                  <h3 className="display text-xl text-soft-black">{o.title}</h3>
                  <span className="text-xs font-semibold uppercase tracking-widest text-gold-dark whitespace-nowrap">{o.price}</span>
                </div>
                <p className="text-sm text-foreground/70 leading-relaxed flex-1">{o.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RÉSERVATION */}
      <section id="reserver" className="py-20 md:py-28 scroll-mt-24">
        <div className="container-editorial max-w-2xl">
          <div className="text-center mb-10">
            <div className="eyebrow mb-4">✦ Échange gratuit & sans engagement</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black mb-4">Réservez votre créneau</h2>
            <p className="text-foreground/70 leading-relaxed">
              Choisissez la date et l'heure qui vous conviennent : un membre de l'équipe
              vous recontacte personnellement pour confirmer votre échange.
            </p>
          </div>

          {done ? (
            <div className="bg-white border border-gold/40 rounded-2xl p-10 text-center shadow-soft">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-gold/15 flex items-center justify-center">
                <Check className="w-7 h-7 text-gold-dark" />
              </div>
              <h3 className="display text-2xl text-soft-black mb-3">Demande envoyée !</h3>
              <p className="text-sm text-foreground/70 leading-relaxed mb-6">
                Merci {firstName} — votre demande d'échange du <strong>{new Date(date + "T00:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à {slot}</strong> est
                bien enregistrée. L'équipe vous recontacte très vite pour confirmer.
              </p>
              <Link to="/" className="inline-flex items-center gap-2 text-sm text-gold-dark hover:underline">
                Retour à l'accueil <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-border rounded-2xl p-6 sm:p-9 shadow-soft">
              <div className="grid grid-cols-2 gap-3 mb-3">
                <input
                  type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Prénom *" maxLength={80}
                  className="w-full px-4 py-3 bg-ivory border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors rounded-lg"
                />
                <input
                  type="text" value={lastName} onChange={(e) => setLastName(e.target.value)}
                  placeholder="Nom *" maxLength={80}
                  className="w-full px-4 py-3 bg-ivory border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3 mb-3">
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" />
                  <input
                    type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="Votre email *" maxLength={255}
                    className="w-full pl-11 pr-4 py-3 bg-ivory border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors rounded-lg"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" />
                  <input
                    type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                    placeholder="Téléphone (optionnel)" maxLength={50}
                    className="w-full pl-11 pr-4 py-3 bg-ivory border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors rounded-lg"
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-xs font-semibold uppercase tracking-widest text-foreground/60 mb-2">
                  <CalendarClock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
                  Date souhaitée *
                </label>
                <input
                  type="date" value={date} min={minDate} onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 bg-ivory border border-border text-sm text-soft-black focus:outline-none focus:border-gold-dark transition-colors rounded-lg"
                />
              </div>

              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-widest text-foreground/60 mb-2">Créneau horaire *</label>
                <div className="flex flex-wrap gap-2">
                  {SLOTS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSlot(s)}
                      className={`px-4 py-2 rounded-full text-sm border transition-all ${
                        slot === s
                          ? "bg-gradient-gold text-soft-black border-gold-dark font-semibold"
                          : "bg-ivory border-border text-foreground/70 hover:border-gold-dark"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="Parlez-nous de votre projet (date du mariage, nombre d'invités, vos besoins…) — optionnel"
                maxLength={2000} rows={4}
                className="w-full px-4 py-3 bg-ivory border border-border text-sm text-soft-black placeholder:text-foreground/40 focus:outline-none focus:border-gold-dark transition-colors rounded-lg resize-none mb-5"
              />

              <button
                onClick={submit}
                disabled={sending}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold tracking-wide hover:shadow-gold transition-all disabled:opacity-60"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {sending ? "Envoi en cours…" : "Réserver mon échange gratuit"}
              </button>
              <p className="text-[11px] text-foreground/50 text-center mt-3">
                Vos informations ne servent qu'à organiser votre échange. Aucune prospection.
              </p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default TeamPage;
