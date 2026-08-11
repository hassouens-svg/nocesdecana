import { Link, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/marketing/Navbar";
import { WelcomePopup } from "@/components/marketing/WelcomePopup";
import { Footer } from "@/components/marketing/Footer";
import { Countdown } from "@/components/Countdown";
import { TEMPLATES } from "@/lib/templates";
import { TemplatePreviewCard } from "@/components/marketing/TemplatePreviewCard";
import { DemoButton } from "@/components/demo/DemoButton";
import { InstallAppButton } from "@/components/install/InstallAppButton";
import { PhoneMockup } from "@/components/marketing/PhoneMockup";
import { LandingVendors } from "@/components/marketing/LandingVendors";
import heroImg from "@/assets/hero-wedding.jpg";
import ctaImg from "@/assets/premium-floral-arch.jpg";
import {
  Globe, Users, Wallet, MapPin, Camera, Mail, LayoutDashboard,
  Sparkles, Palette, Salad, Image as ImageIcon, Gift, Star, Clock,
  Check, ListChecks, FileText, Briefcase, ShieldCheck, Heart, ArrowRight
} from "lucide-react";

const VALUE_CARDS = [
  { icon: Globe, title: "Une page publique unique", desc: "Votre site d'invitation digne d'un magazine, à votre image." },
  { icon: ListChecks, title: "Une organisation simple", desc: "Invités, budget, tâches et plan de table réunis en un seul endroit." },
  { icon: Heart, title: "Un suivi en temps réel", desc: "RSVP, statistiques et notifications synchronisés instantanément." },
  { icon: ShieldCheck, title: "Avancez en confiance", desc: "Guides intégrés, assistant IA et support à chaque étape." },
];

const CHECKLIST = [
  "Page d'invitation publique & personnalisable",
  "RSVP en ligne avec confirmation automatique",
  "Budget, dépenses et plan d'épargne",
  "Plan de table interactif glisser-déposer",
  "Déroulé du Jour J exporté en PDF",
  "Galerie collaborative & souvenirs des invités",
];

const MODULES = [
  { icon: LayoutDashboard, title: "Tableau de bord", desc: "Vos KPIs en un coup d'œil" },
  { icon: Users, title: "Invités & RSVP", desc: "Suivi des réponses en direct" },
  { icon: Wallet, title: "Budget & Épargne", desc: "Chaque euro sous contrôle" },
  { icon: ListChecks, title: "Tâches & Pôles", desc: "Checklists par équipe" },
  { icon: MapPin, title: "Plan de table", desc: "Disposition 2D libre" },
  { icon: Clock, title: "Déroulé Jour J", desc: "Planning minuté, export PDF" },
  { icon: Camera, title: "Galerie & Souvenirs", desc: "Photos, vidéos et notes audio" },
  { icon: FileText, title: "Documents", desc: "Comptes rendus & fiches de mission" },
  { icon: Briefcase, title: "Prestataires", desc: "Fiches partagées par lien" },
];

const DIFFERENTIATORS = [
  { icon: Mail, text: "Enveloppe digitale animée pour les invitations" },
  { icon: Palette, text: "Moodboard collaboratif validé à deux" },
  { icon: Salad, text: "Détection alimentaire automatique dans le plan de table" },
  { icon: ImageIcon, text: "Galerie photos triée par IA (photos avec les mariés)" },
  { icon: Gift, text: "Espace don / cagnotte personnalisable" },
];

const TESTIMONIALS = [
  { name: "Camille & Antoine", city: "Paris", quote: "Notre page Noces de Cana a fait pleurer nos invités avant même la cérémonie. Tout était parfait.", photo: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80" },
  { name: "Léa & Marc", city: "Lyon", quote: "Le plan de table interactif nous a sauvé la vie. Nous avons gagné des semaines de travail.", photo: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=400&q=80" },
  { name: "Sophie & Julien", city: "Bordeaux", quote: "Une plateforme à la hauteur du jour le plus important de notre vie. Élégant, simple, magique.", photo: "https://images.unsplash.com/photo-1525258946800-98cfd641d0de?auto=format&fit=crop&w=400&q=80" },
];

const AVATARS = [
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=100&q=80",
  "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=100&q=80",
  "https://images.unsplash.com/photo-1525258946800-98cfd641d0de?auto=format&fit=crop&w=100&q=80",
  "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=100&q=80",
];

const Landing = () => {
  const futureDate = new Date();
  futureDate.setMonth(futureDate.getMonth() + 8);

  const carouselItems = [...TEMPLATES, ...TEMPLATES];

  // PWA standalone redirect: when installed and opened from home screen,
  // skip the marketing landing and go straight to login.
  const [isStandalone, setIsStandalone] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      // @ts-ignore – iOS Safari
      window.navigator.standalone === true;
    setIsStandalone(!!standalone);
  }, []);
  if (isStandalone) return <Navigate to="/connexion" replace />;

  return (
    <div className="min-h-screen bg-ivory">
      <WelcomePopup />
      <Navbar />

      {/* HERO — texte à gauche, photo + téléphones à droite */}
      <section className="relative overflow-hidden pt-28 md:pt-36 pb-16 md:pb-24">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-10 items-center relative">
          <div className="animate-fade-up">
            <h1 className="display text-4xl md:text-6xl text-soft-black leading-[1.08] text-balance mb-6">
              Préparez votre mariage<br />
              <em className="italiana font-normal text-gold-dark">en toute sérénité.</em>
            </h1>
            <p className="text-base md:text-lg text-foreground/70 max-w-xl mb-8 leading-relaxed">
              Noces de Cana vous accompagne à chaque étape : page publique époustouflante,
              invités, budget, tâches et plan de table — tout en un seul endroit.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <Link to="/inscription" className="px-8 py-4 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold tracking-wide hover:shadow-gold transition-all text-center">
                Créer mon mariage
              </Link>
              <a href="#templates" className="px-8 py-4 rounded-full border border-soft-black/20 text-soft-black text-sm tracking-wide hover:border-gold-dark hover:text-gold-dark transition-all text-center">
                Voir les templates
              </a>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <DemoButton className="rounded-full normal-case tracking-normal text-sm px-6 py-3" label="Essayer la démo (5 min)" />
              <InstallAppButton className="rounded-full normal-case tracking-normal text-sm px-6 py-3" />
            </div>
            {/* Preuve sociale */}
            <div className="flex items-center gap-4 mb-10">
              <div className="flex -space-x-3">
                {AVATARS.map((a, i) => (
                  <img key={i} src={a} alt="Couple accompagné" className="w-10 h-10 rounded-full border-2 border-ivory object-cover" loading="lazy" />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-gold text-gold" />)}
                  <span className="text-sm font-semibold text-soft-black ml-1">4,9/5</span>
                </div>
                <p className="text-xs text-foreground/60">+ de 20 couples accompagnés</p>
              </div>
            </div>
            {/* Compte à rebours */}
            <div className="w-full sm:w-auto sm:inline-block max-w-full bg-white/80 backdrop-blur-sm border border-border rounded-2xl py-4 md:py-5 px-2 sm:px-8 shadow-soft">
              <div className="eyebrow mb-3 text-center">Plus que…</div>
              <Countdown date={futureDate} />
            </div>
          </div>

          {/* Visuel : photo + téléphones de la plateforme */}
          <div className="relative h-[440px] sm:h-[520px] md:h-[580px] animate-fade-in delay-200">
            <div className="absolute inset-y-0 right-0 w-[68%] rounded-[2rem] overflow-hidden shadow-elegant">
              <img src={heroImg} alt="Couple de mariés" className="w-full h-full object-cover" width={1280} height={1600} />
            </div>
            <div className="absolute left-2 top-4 -rotate-3 sm:-rotate-6 z-10">
              <div className="animate-float-soft">
                <PhoneMockup screen="dashboard" className="w-40 sm:w-48 md:w-52" />
              </div>
            </div>
            <div className="absolute left-28 sm:left-44 md:left-52 bottom-0 rotate-3 z-20">
              <div className="animate-float-soft" style={{ animationDelay: "1.2s" }}>
                <PhoneMockup screen="guests" className="w-36 sm:w-44 md:w-48" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 CARTES VALEUR */}
      <section className="pb-20 md:pb-28">
        <div className="container-editorial grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUE_CARDS.map((c) => (
            <div key={c.title} className="bg-white border border-border rounded-2xl p-7 text-center shadow-soft hover:shadow-elegant hover:-translate-y-1 transition-all duration-300">
              <div className="w-12 h-12 mx-auto mb-5 rounded-full bg-gold/15 flex items-center justify-center">
                <c.icon className="w-5 h-5 text-gold-dark" strokeWidth={1.8} />
              </div>
              <h3 className="text-soft-black font-semibold mb-2">{c.title}</h3>
              <p className="text-sm text-foreground/60 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ACCOMPAGNEMENT — texte + checklist à gauche, 3 téléphones à droite */}
      <section id="features" className="py-20 md:py-28 bg-white border-y border-border/60">
        <div className="container-editorial grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div>
            <div className="eyebrow mb-4">✦ Tout ce dont vous avez besoin</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black leading-tight mb-5">
              Un accompagnement complet<br />pour un mariage serein
            </h2>
            <p className="text-foreground/60 mb-8 leading-relaxed max-w-lg">
              Noces de Cana réunit tous les outils essentiels dans une seule application
              pensée pour vous simplifier la vie et sublimer votre grand jour.
            </p>
            <ul className="space-y-3.5 mb-9">
              {CHECKLIST.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-gradient-gold flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-soft-black" strokeWidth={3} />
                  </span>
                  <span className="text-foreground/80">{item}</span>
                </li>
              ))}
            </ul>
            <Link to="/inscription" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold hover:shadow-gold transition-all">
              Découvrir l'app <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="relative flex items-end justify-center gap-2 sm:gap-5">
            <div className="animate-float-soft" style={{ animationDelay: "0.6s" }}>
              <PhoneMockup screen="tasks" className="w-24 sm:w-44 md:w-48 -rotate-3" />
            </div>
            <div className="animate-float-soft z-10 -mb-6">
              <PhoneMockup screen="budget" className="w-28 sm:w-48 md:w-56" />
            </div>
            <div className="animate-float-soft" style={{ animationDelay: "1.4s" }}>
              <PhoneMockup screen="seating" className="w-24 sm:w-44 md:w-48 rotate-3" />
            </div>
          </div>
        </div>
      </section>

      {/* TEMPLATES — vrais aperçus de chaque design */}
      <section id="templates" className="py-20 md:py-28 bg-ivory overflow-hidden">
        <div className="container-editorial mb-14">
          <div className="text-center">
            <div className="eyebrow mb-4">✦ Nos collections</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black mb-4">{TEMPLATES.length} templates conçus pour vous</h2>
            <p className="text-foreground/60 max-w-xl mx-auto">Chacun a sa propre mise en scène, sa typographie et ses animations. Glissez pour découvrir les vrais designs.</p>
          </div>
        </div>
        <div className="relative w-full">
          <div className="flex gap-8 animate-marquee w-max">
            {carouselItems.map((t, idx) => (
              <article key={`${t.id}-${idx}`} className="w-[280px] shrink-0 group">
                <div className="aspect-[3/4] mb-4 relative overflow-hidden rounded-2xl shadow-soft group-hover:shadow-elegant transition-all duration-500 border border-border">
                  <TemplatePreviewCard t={t} />
                  {t.tier === "premium" && (
                    <span className="absolute top-2 right-2 z-10 px-2.5 py-1 text-[9px] uppercase tracking-widest rounded-full bg-gradient-gold text-soft-black shadow">Premium</span>
                  )}
                </div>
                <h3 className="display text-xl text-soft-black text-center">{t.name}</h3>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <span className="w-3 h-3 rounded-full border border-border" style={{ backgroundColor: t.palette.primary }} />
                  <span className="w-3 h-3 rounded-full border border-border" style={{ backgroundColor: t.palette.secondary }} />
                  <span className="w-3 h-3 rounded-full border border-border" style={{ backgroundColor: t.palette.accent }} />
                </div>
                <p className="text-xs text-foreground/50 text-center mt-2">{t.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* MODULES — grille des 9 espaces */}
      <section className="py-20 md:py-28 bg-white border-y border-border/60">
        <div className="container-editorial">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-12 items-center">
            <div>
              <div className="eyebrow mb-4">✦ Tout votre mariage en un lieu</div>
              <h2 className="display text-3xl md:text-5xl text-soft-black leading-tight mb-5">
                Construisez votre avenir<br />pas à pas
              </h2>
              <p className="text-foreground/60 mb-8 leading-relaxed">
                Des premiers préparatifs au grand jour, chaque espace vous aide
                à avancer sereinement, ensemble.
              </p>
              <Link to="/inscription" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold hover:shadow-gold transition-all">
                Créer mon mariage <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {MODULES.map((m) => (
                <div key={m.title} className="bg-ivory border border-border rounded-2xl p-5 text-center hover:shadow-soft hover:border-gold/40 transition-all">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-gold/15 flex items-center justify-center">
                    <m.icon className="w-5 h-5 text-gold-dark" strokeWidth={1.8} />
                  </div>
                  <h3 className="text-sm font-semibold text-soft-black mb-1">{m.title}</h3>
                  <p className="text-[11px] text-foreground/55 leading-snug">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DIFFERENTIATION */}
      <section className="py-20 md:py-28 bg-ivory">
        <div className="container-narrow">
          <div className="text-center mb-14">
            <div className="eyebrow mb-4">✦ L'extraordinaire</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black">Ce que nous offrons en plus</h2>
          </div>
          <ul className="space-y-4">
            {DIFFERENTIATORS.map((d) => (
              <li key={d.text} className="flex items-center gap-5 p-5 bg-white border border-border rounded-2xl hover:shadow-soft hover:border-gold/40 transition-all group">
                <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center group-hover:shadow-gold transition-shadow">
                  <d.icon className="w-5 h-5 text-soft-black" strokeWidth={1.8} />
                </div>
                <div className="flex items-center">
                  <Sparkles className="w-4 h-4 text-gold-dark mr-3 shrink-0" />
                  <p className="text-foreground/85 text-base md:text-lg leading-relaxed font-light">{d.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* PRESTATAIRES */}
      <LandingVendors />

      {/* TÉMOIGNAGES */}
      <section id="testimonials" className="py-20 md:py-28 bg-white border-y border-border/60">
        <div className="container-editorial">
          <div className="text-center mb-14">
            <div className="eyebrow mb-4">✦ Ils nous font confiance</div>
            <h2 className="display text-3xl md:text-5xl text-soft-black">Des couples accompagnés et satisfaits</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="bg-ivory border border-border rounded-2xl p-8 hover:shadow-soft transition-shadow">
                <div className="flex gap-1 mb-5">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-gold text-gold" />)}
                </div>
                <blockquote className="text-foreground/80 leading-relaxed mb-6">"{t.quote}"</blockquote>
                <figcaption className="flex items-center gap-3">
                  <img src={t.photo} alt={t.name} className="w-11 h-11 rounded-full object-cover" loading="lazy" />
                  <div>
                    <div className="text-soft-black font-semibold text-sm notranslate" translate="no">{t.name}</div>
                    <div className="text-xs text-foreground/50">{t.city}</div>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ACCOMPAGNEMENT — lien vers l'équipe */}
      <section className="py-16 md:py-20 bg-ivory">
        <div className="container-editorial">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 border border-gold/30 rounded-[2rem] px-8 md:px-14 py-10 md:py-12 bg-white/60">
            <div className="max-w-xl text-center md:text-left">
              <div className="eyebrow mb-3">✦ Accompagnement humain</div>
              <h2 className="display text-2xl md:text-4xl text-soft-black mb-3">Envie d'être accompagné par des pros ?</h2>
              <p className="text-foreground/70 leading-relaxed text-sm md:text-base">
                Notre équipe d'organisation de mariage, forte de nombreuses années d'expérience,
                vous propose un échange gratuit et sans engagement pour parler de votre projet.
              </p>
            </div>
            <Link to="/equipe" className="shrink-0 inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-gold text-soft-black text-sm font-semibold tracking-wide hover:shadow-gold transition-all">
              Réserver un échange gratuit <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA — bandeau doré avec photo */}
      <section className="py-20 md:py-28 bg-ivory">
        <div className="container-editorial">
          <div className="relative rounded-[2rem] overflow-hidden shadow-elegant">
            <img src={ctaImg} alt="Arche florale de mariage" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-r from-soft-black/80 via-soft-black/60 to-gold-dark/40" />
            <div className="relative px-8 md:px-16 py-16 md:py-24 max-w-2xl">
              <h2 className="display text-3xl md:text-5xl text-ivory leading-tight mb-4">
                Prêts à commencer<br />votre aventure ?
              </h2>
              <p className="text-ivory/80 mb-8 leading-relaxed">
                Rejoignez des centaines de couples et préparez votre mariage
                avec sérénité et confiance.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <Link to="/inscription" className="px-8 py-4 rounded-full bg-white text-soft-black text-sm font-semibold hover:bg-gradient-gold transition-all">
                  Créer mon mariage
                </Link>
                <span className="flex items-center gap-2 text-ivory/80 text-sm">
                  <Globe className="w-4 h-4" /> nocesdecana.app
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Landing;
