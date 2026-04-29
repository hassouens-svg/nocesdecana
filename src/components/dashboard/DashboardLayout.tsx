import { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useWedding } from "@/hooks/useWedding";
import { useTheme } from "@/hooks/useTheme";
import { supabase } from "@/integrations/supabase/client";
import {
  Home, Users, ListChecks, Wallet, UtensilsCrossed, Briefcase,
  LayoutDashboard, Image as ImageIcon, Mail, Gift, Palette, BookOpen,
  Settings, ExternalLink, Moon, Sun, LogOut, Loader2, Grid3x3
} from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

const NAV = [
  { to: "/dashboard", icon: Home, label: "Accueil", end: true },
  { to: "/dashboard/invites", icon: Users, label: "Invités" },
  { to: "/dashboard/plan-de-table", icon: Grid3x3, label: "Plan de table" },
  { to: "/dashboard/taches", icon: ListChecks, label: "Tâches" },
  { to: "/dashboard/budget", icon: Wallet, label: "Budget" },
  { to: "/dashboard/menus", icon: UtensilsCrossed, label: "Menus" },
  { to: "/dashboard/prestataires", icon: Briefcase, label: "Prestataires" },
  { to: "/dashboard/ma-page", icon: LayoutDashboard, label: "Ma Page" },
  { to: "/dashboard/galerie", icon: ImageIcon, label: "Galerie" },
  { to: "/dashboard/enveloppe", icon: Mail, label: "Enveloppe" },
  { to: "/dashboard/cadeaux", icon: Gift, label: "Cadeaux & Dons" },
  { to: "/dashboard/moodboard", icon: Palette, label: "Moodboard" },
  { to: "/dashboard/journal", icon: BookOpen, label: "Journal" },
  { to: "/dashboard/livre-dor", icon: BookOpen, label: "Livre d'or" },
  { to: "/dashboard/parametres", icon: Settings, label: "Paramètres" },
];

export function DashboardLayout({ children, title }: { children: ReactNode; title?: string }) {
  const { wedding, loading } = useWedding();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();

  if (loading || !wedding) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  }

  const dateLabel = wedding.wedding_date ? format(parseISO(wedding.wedding_date), "d MMMM yyyy", { locale: fr }) : "Date à définir";

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-card">
        <Link to="/" className="px-6 py-6 italiana text-2xl tracking-wider">Noces de Cana</Link>
        <nav className="flex-1 px-3 overflow-y-auto">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 my-0.5 text-sm transition-all rounded ${
                  isActive
                    ? "bg-gradient-gold text-soft-black font-medium"
                    : "text-foreground/70 hover:bg-secondary hover:text-foreground"
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <button
            onClick={async () => { await supabase.auth.signOut(); nav("/"); }}
            className="flex items-center gap-2 text-sm text-foreground/60 hover:text-destructive transition-colors w-full"
          >
            <LogOut className="w-4 h-4" /> Se déconnecter
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 border-b border-border bg-card/50 backdrop-blur flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="min-w-0">
            <div className="display text-xl truncate">{wedding.partner1_name} & {wedding.partner2_name}</div>
            <div className="text-xs uppercase tracking-widest text-foreground/50">{dateLabel}</div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggle} className="p-2 hover:bg-secondary rounded transition-colors" aria-label="Thème">
              {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <a href={`/${wedding.slug}`} target="_blank" rel="noopener noreferrer"
              className="px-4 py-2 text-xs uppercase tracking-widest border border-soft-black/20 hover:border-gold-dark hover:text-gold-dark transition-all flex items-center gap-2">
              <ExternalLink className="w-3 h-3" /> Voir ma page
            </a>
          </div>
        </header>
        <main className="flex-1 p-6 md:p-10 overflow-x-hidden">
          {title && <h1 className="display text-3xl md:text-4xl mb-8">{title}</h1>}
          {children}
        </main>
      </div>
    </div>
  );
}
