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
import heroImg from "@/assets/hero-wedding.jpg";
import {
  Globe, Users, Wallet, MapPin, Camera, Mail,
  Sparkles, Palette, Salad, Image as ImageIcon, Gift, Star, Clock
} from "lucide-react";

const FEATURES = [
  { icon: Globe, title: "Page publique personnalisable", desc: "Une page d'invitation digne d'un magazine, à votre image." },
  { icon: Mail, title: "RSVP en ligne", desc: "Confirmation automatique élégante envoyée à chaque invité." },
  { icon: Users, title: "Gestion des invités", desc: "Organisez les invités des deux côtés en un clin d'œil." },
  { icon: Wallet, title: "Budget & dépenses", desc: "Suivez chaque euro avec clarté et sérénité." },
  { icon: MapPin, title: "Plan de table interactif", desc: "Glissez-déposez vos invités. Aucune erreur possible." },
  { icon: Clock, title: "Déroulé du Jour J", desc: "Plusieurs plannings minutés, export PDF élégant et envoi automatique à toutes vos équipes." },
  { icon: Camera, title: "Galerie collaborative", desc: "QR code pour vos invités, tri intelligent par IA." },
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

const Landing = () => {
  const futureDate = new Date();
  futureDate.setMonth(futureDate.getMonth() + 8);

  // Duplicate templates for infinite carousel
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

      {/* HERO */}
      <section className="relative min-h-screen flex items-center pt-20">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Couple de mariés" className="w-full h-full object-cover" width={1920} height={1280} />
          <div className="absolute inset-0 bg-gradient-to-b from-ivory/60 via-ivory/30 to-ivory" />
        </div>
        <div className="container-editorial relative z-10 py-20">
          <div className="max-w-3xl mx-auto text-center animate-fade-up">
            <div className="eyebrow mb-6">✦ La plateforme premium pour votre mariage ✦</div>
            <h1 className="display text-5xl md:text-7xl lg:text-8xl text-soft-black leading-[1.05] text-balance mb-8">
              Votre mariage,<br />
              <em className="italiana font-normal text-gold-dark">magnifiquement</em> organisé
            </h1>
            <p className="text-lg md:text-xl text-foreground/70 max-w-2xl mx-auto mb-10 leading-relaxed">
              Créez une page publique époustouflante, gérez vos invités, votre budget et vos tâches —
              tout en un seul endroit.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
              <Link to="/inscription" className="px-8 py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all duration-500 shadow-elegant">
                Créer mon mariage
              </Link>
              <a href="#templates" className="px-8 py-4 border border-soft-black/20 text-soft-black text-sm tracking-widest uppercase hover:border-gold-dark hover:text-gold-dark transition-all">
                Voir les templates
              </a>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-16">
              <DemoButton />
              <InstallAppButton />
            </div>
            <div className="bg-ivory/70 backdrop-blur-sm py-8 px-6 rounded inline-block shadow-soft">
              <div className="eyebrow mb-4">Plus que…</div>
              <Countdown date={futureDate} />
            </div>
          </div>
        </div>
      </section>

      {/* TEMPLATES — infinite marquee carousel */}
      <section id="templates" className="py-24 md:py-32 bg-background overflow-hidden">
        <div className="container-editorial mb-16">
          <div className="text-center">
            <div className="eyebrow mb-4">Nos collections</div>
            <h2 className="display text-4xl md:text-6xl text-soft-black mb-4">10 templates conçus pour vous</h2>
            <div className="gold-divider" />
            <p className="text-foreground/60 max-w-xl mx-auto">Chaque template est pensé comme une œuvre de papeterie haut de gamme. Glissez pour découvrir.</p>
          </div>
        </div>
        <div className="relative w-full">
          <div className="flex gap-8 animate-marquee w-max">
            {carouselItems.map((t, idx) => (
              <article key={`${t.id}-${idx}`} className="w-[280px] shrink-0 group">
                <div
                  className="aspect-[3/4] mb-4 relative overflow-hidden shadow-soft group-hover:shadow-elegant transition-all duration-500"
                  style={{ backgroundColor: t.palette.secondary }}
                >
                  <div className="absolute inset-6 border" style={{ borderColor: t.palette.accent }}>
                    <div className="h-full flex flex-col items-center justify-center text-center p-4">
                      <div className="text-[10px] uppercase tracking-[0.3em] mb-3" style={{ color: t.palette.accent }}>
                        Save the Date
                      </div>
                      <div className="display text-2xl mb-1" style={{ color: t.palette.primary }}>Marie</div>
                      <div className="italiana text-lg" style={{ color: t.palette.accent }}>&</div>
                      <div className="display text-2xl mb-3" style={{ color: t.palette.primary }}>Thomas</div>
                      <div className="w-8 h-px" style={{ backgroundColor: t.palette.accent }} />
                      <div className="text-[10px] tracking-widest mt-3" style={{ color: t.palette.primary }}>14 · 06 · 2026</div>
                    </div>
                  </div>
                </div>
                <h3 className="display text-xl text-soft-black text-center">{t.name}</h3>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.palette.primary }} />
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.palette.secondary }} />
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.palette.accent }} />
                </div>
                <p className="text-xs text-foreground/50 text-center mt-2">{t.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24 md:py-32 bg-secondary">
        <div className="container-editorial">
          <div className="text-center mb-16">
            <div className="eyebrow mb-4">Tout ce dont vous avez besoin</div>
            <h2 className="display text-4xl md:text-6xl text-soft-black">Fonctionnalités essentielles</h2>
            <div className="gold-divider" />
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-border">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-background p-10 hover:bg-ivory transition-colors">
                <f.icon className="w-8 h-8 text-gold-dark mb-6" strokeWidth={1.5} />
                <h3 className="display text-xl text-soft-black mb-3">{f.title}</h3>
                <p className="text-sm text-foreground/60 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DIFFERENTIATION */}
      <section className="py-24 md:py-32 bg-background">
        <div className="container-narrow">
          <div className="text-center mb-16">
            <div className="eyebrow mb-4">L'extraordinaire</div>
            <h2 className="display text-4xl md:text-6xl text-soft-black">Ce que nous offrons en plus</h2>
            <div className="gold-divider" />
          </div>
          <ul className="space-y-6">
            {DIFFERENTIATORS.map((d) => (
              <li key={d.text} className="flex items-start gap-6 p-6 bg-secondary/40 hover:bg-secondary transition-colors group">
                <div className="shrink-0 w-12 h-12 bg-gradient-gold flex items-center justify-center group-hover:shadow-gold transition-shadow">
                  <d.icon className="w-5 h-5 text-soft-black" strokeWidth={1.5} />
                </div>
                <div className="flex items-center">
                  <Sparkles className="w-4 h-4 text-gold-dark mr-3 shrink-0" />
                  <p className="text-foreground/90 text-lg leading-relaxed font-light">{d.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="py-24 md:py-32 bg-secondary">
        <div className="container-editorial">
          <div className="text-center mb-16">
            <div className="eyebrow mb-4">Ils ont dit oui</div>
            <h2 className="display text-4xl md:text-6xl text-soft-black">Ce que disent nos couples</h2>
            <div className="gold-divider" />
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="bg-background p-10 text-center">
                <img src={t.photo} alt={t.name} className="w-20 h-20 rounded-full object-cover mx-auto mb-6" loading="lazy" />
                <div className="flex justify-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-gold text-gold" />)}
                </div>
                <blockquote className="display italic text-lg text-foreground/80 leading-relaxed mb-6">"{t.quote}"</blockquote>
                <figcaption>
                  <div className="text-soft-black font-medium">{t.name}</div>
                  <div className="text-xs uppercase tracking-widest text-foreground/50 mt-1">{t.city}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-gradient-dark text-ivory relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-gold rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gold-dark rounded-full blur-3xl" />
        </div>
        <div className="container-narrow relative text-center">
          <Sparkles className="w-10 h-10 text-gold mx-auto mb-8" strokeWidth={1.2} />
          <h2 className="display text-4xl md:text-6xl text-balance mb-6">
            Votre grand jour <em className="italiana text-gold">mérite le meilleur</em>
          </h2>
          <p className="text-ivory/70 text-lg mb-10 max-w-xl mx-auto">
            Rejoignez des centaines de couples qui ont fait confiance à Noces de Cana pour le plus beau jour de leur vie.
          </p>
          <Link to="/inscription" className="inline-block px-10 py-4 bg-gradient-gold text-soft-black text-sm tracking-widest uppercase hover:shadow-gold transition-all">
            Commencer maintenant
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Landing;
