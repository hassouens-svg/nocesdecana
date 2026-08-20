import { ReactNode, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/useAdmin";
import { LayoutDashboard, Heart, UserCog, Settings, LogOut, Loader2, ShieldCheck, Menu, X, Briefcase, Inbox, Mail, SlidersHorizontal, BarChart3, CalendarClock } from "lucide-react";

const NAV = [
  { to: "/admin/dashboard", icon: LayoutDashboard, label: "Vue globale", end: true },
  { to: "/admin/statistiques", icon: BarChart3, label: "Statistiques" },
  { to: "/admin/mariages", icon: Heart, label: "Tous les mariages" },
  { to: "/admin/fonctionnalites", icon: SlidersHorizontal, label: "Fonctionnalités" },
  { to: "/admin/comptes", icon: UserCog, label: "Gestion des comptes" },
  { to: "/admin/prestataires", icon: Briefcase, label: "Prestataires" },
  { to: "/admin/candidatures-prestataires", icon: Inbox, label: "Candidatures presta." },
  { to: "/admin/messages", icon: Mail, label: "Messages" },
  { to: "/admin/demandes", icon: CalendarClock, label: "Demandes d'échange" },
  { to: "/admin/config", icon: Settings, label: "Configuration" },
];

export function AdminLayout({ children, title }: { children: ReactNode; title?: string }) {
  const { loading, email } = useAdmin();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="w-6 h-6 animate-spin text-slate-500" /></div>;
  }

  const Sidebar = ({ onItemClick }: { onItemClick?: () => void }) => (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
      <Link to="/admin/dashboard" onClick={onItemClick} className="px-6 py-6 border-b border-slate-200">
        <div className="flex items-center gap-2 text-slate-900 font-semibold">
          <ShieldCheck className="w-5 h-5 text-slate-700" />
          <span>Noces de Cana Admin</span>
        </div>
        <div className="text-[11px] uppercase tracking-widest text-slate-400 mt-1">Super administrateur</div>
      </Link>
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={onItemClick}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2 my-0.5 text-sm rounded transition-colors ${isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            <n.icon className="w-4 h-4" />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-200">
        <div className="text-xs text-slate-500 mb-2 truncate">{email}</div>
        <button onClick={async () => { await supabase.auth.signOut(); nav("/admin/connexion"); }}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-red-600">
          <LogOut className="w-4 h-4" /> Déconnexion
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <div className="hidden md:flex sticky top-0 h-screen">
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative z-10 h-full">
            <Sidebar onItemClick={() => setOpen(false)} />
            <button onClick={() => setOpen(false)} className="absolute top-4 right-[-44px] w-10 h-10 bg-white rounded-full shadow flex items-center justify-center text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center gap-3">
          <button onClick={() => setOpen(true)} className="md:hidden p-2 -ml-2 text-slate-700" aria-label="Menu">
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-base md:text-lg font-semibold text-slate-900 truncate">{title || "Administration"}</h1>
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
