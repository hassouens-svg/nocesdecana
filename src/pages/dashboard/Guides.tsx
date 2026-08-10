import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { GUIDES, type Guide } from "@/lib/guidesContent";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  Search, Play, MessageCircleQuestion, RotateCcw, ArrowRight,
  Home, Users, Grid3x3, ListChecks, Clock, FileText, Wallet,
  UtensilsCrossed, Briefcase, LayoutDashboard, Image as ImageIcon,
  Sparkles, Gift, Palette, BookOpen, Settings as SettingsIcon,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  accueil: Home,
  invites: Users,
  "plan-de-table": Grid3x3,
  taches: ListChecks,
  deroule: Clock,
  documents: FileText,
  budget: Wallet,
  menus: UtensilsCrossed,
  prestataires: Briefcase,
  "ma-page": LayoutDashboard,
  galerie: ImageIcon,
  invitation: Sparkles,
  cadeaux: Gift,
  moodboard: Palette,
  journal: BookOpen,
  "livre-or": BookOpen,
  parametres: SettingsIcon,
};

export default function Guides() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Ouvre un guide précis via l'ancre (#plan-de-table) — utilisé par les astuces de page.
  useEffect(() => {
    const id = location.hash.replace("#", "");
    if (id && GUIDES.some((g) => g.id === id)) setOpenId(id);
  }, [location.hash]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDES;
    return GUIDES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.steps.some((s) => s.toLowerCase().includes(q))
    );
  }, [query]);

  const open: Guide | undefined = GUIDES.find((g) => g.id === openId);

  const replayTour = () => {
    navigate("/dashboard");
    setTimeout(() => window.dispatchEvent(new Event("ndc:replay-tour")), 300);
  };

  const openChat = () => window.dispatchEvent(new Event("ndc:open-help-chat"));

  return (
    <DashboardLayout title="Guides & aide">
      {/* Bandeau d'accueil */}
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <div className="border border-border bg-card p-5 md:p-6 flex items-start gap-4">
          <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-gold flex items-center justify-center">
            <MessageCircleQuestion className="w-5 h-5 text-soft-black" />
          </div>
          <div className="min-w-0">
            <div className="display text-xl mb-1">Une question ?</div>
            <p className="text-sm text-foreground/70 mb-3">
              L'assistant IA connaît toutes les fonctionnalités de Noces de Cana et vous répond instantanément, 24h/24.
            </p>
            <button
              onClick={openChat}
              className="px-4 py-2 bg-gold-dark text-soft-black text-xs uppercase tracking-widest hover:bg-gold-dark/90 transition-colors"
            >
              Poser ma question
            </button>
          </div>
        </div>
        <div className="border border-border bg-card p-5 md:p-6 flex items-start gap-4">
          <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-gold flex items-center justify-center">
            <RotateCcw className="w-5 h-5 text-soft-black" />
          </div>
          <div className="min-w-0">
            <div className="display text-xl mb-1">Visite guidée</div>
            <p className="text-sm text-foreground/70 mb-3">
              Parcourez les 17 espaces de l'application étape par étape, comme à votre première connexion.
            </p>
            <button
              onClick={replayTour}
              className="px-4 py-2 border border-soft-black/20 text-xs uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all"
            >
              Rejouer la visite
            </button>
          </div>
        </div>
      </div>

      {/* Recherche */}
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un guide (ex : épargne, QR code, import Excel…)"
          className="w-full pl-10 pr-4 py-2.5 bg-card border border-border text-sm focus:outline-none focus:border-gold-dark transition-colors"
        />
      </div>

      {/* Grille des guides */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((g) => {
          const Icon = ICONS[g.id] ?? BookOpen;
          return (
            <button
              key={g.id}
              onClick={() => setOpenId(g.id)}
              className="group text-left border border-border bg-card overflow-hidden hover:border-gold-dark/60 hover:shadow-lg transition-all"
            >
              <div className="relative aspect-video bg-secondary overflow-hidden">
                <img
                  src={g.shots[0]}
                  alt={`Aperçu de l'espace ${g.title}`}
                  loading="lazy"
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
                {g.video && (
                  <span className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-soft-black/85 text-ivory text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full">
                    <Play className="w-3 h-3" /> Vidéo
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="w-4 h-4 text-gold-dark" strokeWidth={1.5} />
                  <span className="display text-lg">{g.title}</span>
                </div>
                <p className="text-xs text-foreground/60 leading-relaxed">{g.tagline}</p>
              </div>
            </button>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <p className="text-sm text-foreground/50 py-10 text-center">
          Aucun guide ne correspond à « {query} ». Essayez l'assistant IA en bas à droite !
        </p>
      )}

      {/* Détail d'un guide */}
      <Dialog open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {open && (
            <div>
              <div className="display text-2xl mb-1">{open.title}</div>
              <p className="text-sm text-foreground/60 mb-4">{open.tagline}</p>

              {open.video && (
                <video
                  src={open.video}
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full aspect-video bg-soft-black rounded-md mb-4"
                />
              )}

              <ol className="space-y-3 mb-5">
                {open.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="w-6 h-6 shrink-0 rounded-full bg-gradient-gold text-soft-black text-xs flex items-center justify-center font-medium">
                      {i + 1}
                    </span>
                    <span className="text-foreground/80 leading-relaxed pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>

              {open.tips && open.tips.length > 0 && (
                <div className="border-l-2 border-gold-dark bg-secondary/50 p-4 mb-5">
                  <div className="text-[10px] uppercase tracking-widest text-gold-dark mb-2">Bon à savoir</div>
                  <ul className="space-y-1.5">
                    {open.tips.map((t, i) => (
                      <li key={i} className="text-xs text-foreground/75">{t}</li>
                    ))}
                  </ul>
                </div>
              )}

              {open.shots.length > 1 && (
                <div className="grid grid-cols-2 gap-3 mb-5">
                  {open.shots.slice(1).map((s) => (
                    <img key={s} src={s} alt={`${open.title} — détail`} loading="lazy" className="w-full rounded-md border border-border" />
                  ))}
                </div>
              )}

              <Link
                to={open.route}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gold-dark text-soft-black text-xs uppercase tracking-widest hover:bg-gold-dark/90 transition-colors"
              >
                Ouvrir « {open.title} » <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
