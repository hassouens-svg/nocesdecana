import { ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useWedding } from "@/hooks/useWedding";
import { useTheme } from "@/hooks/useTheme";
import { supabase } from "@/integrations/supabase/client";
import {
  Home, Users, ListChecks, Wallet, UtensilsCrossed, Briefcase,
  LayoutDashboard, Image as ImageIcon, Mail, Gift, Palette, BookOpen,
  Settings, ExternalLink, Moon, Sun, LogOut, Loader2, Grid3x3, Menu, X, Clock, FileText, Sparkles, GraduationCap, Briefcase as BriefcaseIcon, PanelLeftClose, PanelLeftOpen
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { DemoBanner } from "@/components/demo/DemoBanner";
import { useTour } from "@/components/tour/TourContext";
import { PostLoginInstallPrompt } from "@/components/install/PostLoginInstallPrompt";
import { PageHint } from "@/components/guides/PageHint";
import { useAuth } from "@/hooks/useAuth";
import { isFeatureEnabled } from "@/lib/featureFlags";

type NavItem = { to: string; icon: any; label: string; end?: boolean; key?: string };

const NAV: NavItem[] = [
  { to: "/dashboard", icon: Home, label: "Accueil", end: true },
  { to: "/dashboard/invites", icon: Users, label: "Invités", key: "invites" },
  { to: "/dashboard/plan-de-table", icon: Grid3x3, label: "Plan de table", key: "plan-de-table" },
  { to: "/dashboard/taches", icon: ListChecks, label: "Tâches", key: "taches" },
  { to: "/dashboard/derouler", icon: Clock, label: "Déroulé Jour J", key: "derouler" },
  { to: "/dashboard/comptes-rendus", icon: FileText, label: "Documents", key: "comptes-rendus" },
  { to: "/dashboard/budget", icon: Wallet, label: "Budget", key: "budget" },
  { to: "/dashboard/menus", icon: UtensilsCrossed, label: "Menus", key: "menus" },
  { to: "/dashboard/prestataires", icon: Briefcase, label: "Prestataires", key: "prestataires" },
  { to: "/dashboard/ma-page", icon: LayoutDashboard, label: "Ma Page", key: "ma-page" },
  { to: "/dashboard/galerie", icon: ImageIcon, label: "Galerie", key: "galerie" },
  { to: "/dashboard/invitation", icon: Sparkles, label: "Personnaliser invitation", key: "invitation" },
  { to: "/dashboard/invitation/templates", icon: Sparkles, label: "Choisir mon template", key: "invitation" },
  { to: "/dashboard/cadeaux", icon: Gift, label: "Cadeaux & Dons", key: "cadeaux" },
  { to: "/dashboard/moodboard", icon: Palette, label: "Moodboard", key: "moodboard" },
  { to: "/dashboard/journal", icon: BookOpen, label: "Journal", key: "journal" },
  { to: "/dashboard/livre-dor", icon: BookOpen, label: "Livre d'or", key: "livre-dor" },
  { to: "/dashboard/guides", icon: GraduationCap, label: "Guides", key: "guides" },
  { to: "/dashboard/parametres", icon: Settings, label: "Paramètres" },
];

export function DashboardLayout({ children, title }: { children: ReactNode; title?: string }) {
  const { wedding, loading, refresh, isPlanner } = useWedding();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Computer / tablet: the menu can shrink to its icons (remembered on this device).
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("ndc_sidebar_collapsed") === "1"; } catch { return false; }
  });
  const toggleCollapsed = () => setCollapsed((c) => {
    try { localStorage.setItem("ndc_sidebar_collapsed", c ? "0" : "1"); } catch { /* private mode */ }
    return !c;
  });
  const tour = useTour();
  const { user } = useAuth();

  useEffect(() => {
    if (!wedding) return;
    tour.setOnComplete(async () => {
      if (!wedding.tour_completed) {
        await supabase.from("weddings").update({ tour_completed: true }).eq("id", wedding.id);
        refresh();
      }
    });
    const force = sessionStorage.getItem("force_tour") === "1";
    const shouldAutoStart = force || (wedding.is_demo && !tour.isOpen && !sessionStorage.getItem("tour_started")) || (!wedding.tour_completed && !sessionStorage.getItem("tour_started"));
    if (shouldAutoStart) {
      sessionStorage.setItem("tour_started", "1");
      sessionStorage.removeItem("force_tour");
      tour.start();
    }
    const onReplay = () => tour.start();
    window.addEventListener("ndc:replay-tour", onReplay);
    return () => window.removeEventListener("ndc:replay-tour", onReplay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wedding?.id]);

  if (loading || !wedding) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  }

  const dateLabel = wedding.wedding_date ? format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr }) : "Date à définir";
  // Modules masqués par l'admin : on ne les affiche pas dans la navigation
  const visibleNav = NAV.filter((item) => !item.key || isFeatureEnabled(wedding, item.key));

  const sidebar = (small: boolean) => (
    <>
      <Link to="/" title="Noces de Cana" className={small ? "py-6 italiana text-xl tracking-wider block text-center" : "px-6 py-6 italiana text-2xl tracking-wider block"}>{small ? "NC" : "Noces de Cana"}</Link>
      <nav className={`flex-1 overflow-y-auto ${small ? "px-2" : "px-3"}`}>
        {isPlanner && (
          <NavLink
            to="/organisateur"
            onClick={() => setMobileOpen(false)}
            title={small ? "Mes mariages clients" : undefined}
            aria-label={small ? "Mes mariages clients" : undefined}
            className={`flex items-center gap-3 py-2.5 my-0.5 mb-2 text-sm rounded border border-gold-dark/40 text-gold-dark hover:bg-gold/10 transition-all ${small ? "justify-center px-0" : "px-3"}`}
          >
            <BriefcaseIcon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            {!small && <span>Mes mariages clients</span>}
          </NavLink>
        )}
        {visibleNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            title={small ? item.label : undefined}
            aria-label={small ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 py-2.5 my-0.5 text-sm transition-all rounded ${small ? "justify-center px-0" : "px-3"} ${
                isActive
                  ? "bg-gradient-gold text-soft-black font-medium"
                  : "text-foreground/70 hover:bg-secondary hover:text-foreground"
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            {!small && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={`border-t border-border ${small ? "py-4 px-2" : "p-4"}`}>
        <button
          onClick={async () => { await supabase.auth.signOut(); nav("/"); }}
          title={small ? "Se déconnecter" : undefined}
          aria-label={small ? "Se déconnecter" : undefined}
          className={`flex items-center gap-2 text-sm text-foreground/60 hover:text-destructive transition-colors w-full ${small ? "justify-center" : ""}`}
        >
          <LogOut className="w-4 h-4" /> {!small && "Se déconnecter"}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className={`hidden md:flex ${collapsed ? "w-16" : "w-64"} shrink-0 flex-col border-r border-border bg-card sticky top-0 h-screen transition-[width] duration-200`}>
        {sidebar(collapsed)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] flex flex-col border-r border-border bg-card animate-in slide-in-from-left">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-2 hover:bg-secondary rounded"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 border-b border-border bg-card/50 backdrop-blur flex items-center justify-between px-4 md:px-6 sticky top-0 z-30 gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 hover:bg-secondary rounded shrink-0"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={toggleCollapsed}
            className="hidden md:inline-flex p-2 hover:bg-secondary rounded shrink-0"
            aria-label={collapsed ? "Déplier le menu" : "Replier le menu"}
            title={collapsed ? "Déplier le menu" : "Replier le menu"}
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="display text-lg md:text-xl truncate">{wedding.partner1_name} & {wedding.partner2_name}</div>
            <div className="text-xs uppercase tracking-widest text-foreground/50 truncate">{dateLabel}</div>
          </div>
          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            <button onClick={toggle} className="p-2 hover:bg-secondary rounded transition-colors" aria-label="Thème">
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <a href={`/${wedding.slug}`} target="_blank" rel="noopener noreferrer"
              className="px-3 md:px-4 py-2 text-xs uppercase tracking-widest border border-soft-black/20 hover:border-gold-dark hover:text-gold-dark transition-all flex items-center gap-2">
              <ExternalLink className="w-3 h-3" /> <span className="hidden sm:inline">Voir ma page</span>
            </a>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-10 overflow-x-clip">
          {title && <h1 className="display text-2xl md:text-4xl mb-6 md:mb-8">{title}</h1>}
          {children}
        </main>
      </div>
      {wedding.is_demo && wedding.demo_expires_at && <DemoBanner expiresAt={wedding.demo_expires_at} />}
      {!wedding.is_demo && <PostLoginInstallPrompt userId={user?.id} />}
      <PageHint />
    </div>
  );
}
