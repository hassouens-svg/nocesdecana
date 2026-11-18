import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Countdown } from "@/components/Countdown";
import { Users, Wallet, ListChecks, AlertCircle, Activity, Camera, Loader2, Mail, FileText, Briefcase, PiggyBank, BookOpen, Image as ImageIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { parseISO, differenceInDays, format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { activityActor } from "@/lib/collaborators";
import { totalSpent } from "@/lib/budget";

// Icône + lien pour chaque type d'activité enregistré par la base
const ACTIVITY_META: Record<string, { icon: any; to: string | null }> = {
  guest: { icon: Users, to: "/dashboard/invites" },
  guests: { icon: Users, to: "/dashboard/invites" },
  rsvp: { icon: Mail, to: "/dashboard/invites" },
  invitation: { icon: Mail, to: "/dashboard/invites" },
  task: { icon: ListChecks, to: "/dashboard/taches" },
  tasks: { icon: ListChecks, to: "/dashboard/taches" },
  document: { icon: FileText, to: "/dashboard/comptes-rendus" },
  documents: { icon: FileText, to: "/dashboard/comptes-rendus" },
  budget: { icon: Wallet, to: "/dashboard/budget" },
  savings: { icon: PiggyBank, to: "/dashboard/budget" },
  vendor: { icon: Briefcase, to: "/dashboard/prestataires" },
  vendors: { icon: Briefcase, to: "/dashboard/prestataires" },
  vendor_favorite: { icon: Briefcase, to: "/dashboard/prestataires" },
  gallery: { icon: ImageIcon, to: "/dashboard/galerie" },
  photo: { icon: Camera, to: "/dashboard/galerie" },
  guestbook: { icon: BookOpen, to: "/dashboard/livre-dor" },
};

const isConfirmed = (status?: string | null) => status === "yes" || status === "confirmed";
const isDeclined = (status?: string | null) => status === "no" || status === "declined";
const isMaybe = (status?: string | null) => status === "maybe";
const isPending = (status?: string | null) => !status || status === "no_response" || status === "pending";

export default function DashboardHome() {
  const { wedding, refresh, user } = useWedding();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const statsRequestRef = useRef(0);
  const [stats, setStats] = useState({ guests: { total: 0, yes: 0, no: 0, maybe: 0, pending: 0 }, budget: { total: 0, spent: 0 }, tasks: { total: 0, todo: 0, late: 0 } });
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (!wedding) return;
    const loadStats = async () => {
      const requestId = ++statsRequestRef.current;
      const [g, b, t, a] = await Promise.all([
        supabase.from("guests").select("rsvp_status, guest_count").eq("wedding_id", wedding.id),
        supabase.from("budget_items").select("estimated_amount, actual_amount, paid_amount, payment_status").eq("wedding_id", wedding.id),
        supabase.from("tasks").select("status, due_date").eq("wedding_id", wedding.id),
        supabase.from("activities").select("*").eq("wedding_id", wedding.id).order("created_at", { ascending: false }).limit(20),
      ]);
      if (requestId !== statsRequestRef.current) return;
      if (g.error || b.error || t.error || a.error) return;
      const guests = g.data || [];
      const tasks = t.data || [];
      const today = new Date();
      // Count rows (not guest_count) so the KPI matches the Guests list (each entry = 1 person/foyer).
      const confirmedGuests = guests.filter(x => isConfirmed(x.rsvp_status)).length;
      const refusedGuests = guests.filter(x => isDeclined(x.rsvp_status)).length;
      const maybeGuests = guests.filter(x => isMaybe(x.rsvp_status)).length;
      const pendingGuests = guests.filter(x => isPending(x.rsvp_status)).length;
      setStats({
        guests: {
          total: guests.length,
          yes: confirmedGuests,
          no: refusedGuests,
          maybe: maybeGuests,
          pending: pendingGuests,
        },

        budget: {
          total: (b.data || []).reduce((s, x) => s + Number(x.estimated_amount || 0), 0),
          spent: totalSpent((b.data || []) as any[]),
        },
        tasks: {
          total: tasks.length,
          todo: tasks.filter(x => x.status !== "done").length,
          late: tasks.filter(x => x.status !== "done" && x.due_date && new Date(x.due_date) < today).length,
        },
      });
      setActivities(a.data || []);
    };
    loadStats();
    // Refresh KPIs when tab regains focus or becomes visible again
    const onFocus = () => { loadStats(); };
    const onVisible = () => { if (document.visibilityState === "visible") loadStats(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    // Realtime: any change to guests/tasks/budget for this wedding refreshes stats
    const channel = supabase
      .channel(`home-stats-${wedding.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "guests", filter: `wedding_id=eq.${wedding.id}` }, () => loadStats())
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `wedding_id=eq.${wedding.id}` }, () => loadStats())
      .on("postgres_changes", { event: "*", schema: "public", table: "budget_items", filter: `wedding_id=eq.${wedding.id}` }, () => loadStats())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "activities", filter: `wedding_id=eq.${wedding.id}` }, (payload) => {
        setActivities((prev) => [payload.new as any, ...prev].slice(0, 20));
      })
      .subscribe();
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [wedding?.id]);

  if (!wedding) {
    return (
      <DashboardLayout>
        <div className="min-h-[50vh] flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-gold-dark" />
        </div>
      </DashboardLayout>
    );
  }

  const weddingDate = wedding.wedding_date ? parseISO(wedding.wedding_date) : null;
  const daysLeft = weddingDate ? differenceInDays(weddingDate, new Date()) : null;
  const budgetPct = stats.budget.total > 0 ? Math.min(100, (stats.budget.spent / stats.budget.total) * 100) : 0;
  const rsvpPct = stats.guests.total > 0 ? Math.round(((stats.guests.yes + stats.guests.no + stats.guests.maybe) / stats.guests.total) * 100) : 0;
  const coverPhoto = wedding.couple_photo_url || wedding.hero_image_url || null;

  const uploadCover = async (file: File) => {
    if (!file || !wedding) return;
    if (file.size > 15 * 1024 * 1024) { toast.error("Image trop lourde (max 15 Mo)"); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `wedding-${wedding.id}/cover-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("gallery").getPublicUrl(path);
      const { error: e2 } = await supabase.from("weddings").update({ couple_photo_url: data.publicUrl }).eq("id", wedding.id);
      if (e2) throw e2;
      toast.success("Photo principale mise à jour");
      await refresh();
    } catch (e: any) { toast.error(e.message || "Erreur"); }
    finally { setUploading(false); }
  };

  return (
    <DashboardLayout title={`Bonjour ${wedding.partner1_name} & ${wedding.partner2_name}`}>
      {/* Hero couple photo */}
      <div className="relative mb-6 sm:mb-8 overflow-hidden bg-secondary/40 border border-border h-48 sm:h-64 md:h-80">
        {coverPhoto ? (
          <img src={coverPhoto} alt={`${wedding.partner1_name} & ${wedding.partner2_name}`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-foreground/40 px-4 text-center">
            <Camera className="w-8 h-8 mb-2" />
            <div className="text-xs uppercase tracking-widest">Ajoutez votre photo principale</div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-ivory">
          <div className="display text-2xl sm:text-3xl md:text-4xl italic">{wedding.partner1_name} &amp; {wedding.partner2_name}</div>
          {weddingDate && (
            <div className="text-xs sm:text-sm tracking-widest uppercase mt-1 opacity-90">
              {format(weddingDate, "d MMMM yyyy", { locale: fr })}{daysLeft !== null && daysLeft >= 0 ? ` · J-${daysLeft}` : ""}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="absolute top-3 right-3 px-3 py-2 bg-white/90 hover:bg-white text-soft-black text-[10px] sm:text-xs uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          {coverPhoto ? "Changer" : "Importer"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
      </div>

      {daysLeft !== null && daysLeft <= 30 && daysLeft >= 0 && (
        <div className="mb-6 p-4 sm:p-5 bg-gradient-gold/20 border border-gold flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
          <div>
            <div className="font-medium">J-{daysLeft} avant le grand jour</div>
            <div className="text-sm text-foreground/70">Confirmez les derniers détails avec vos prestataires et envoyez les rappels RSVP.</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <Card icon={Users} label="Invités" value={`${stats.guests.yes} ✓`}>
          <div className="text-xs text-foreground/60 mt-1">{stats.guests.no} refus · {stats.guests.pending} en attente</div>
          <div className="mt-3 h-1 bg-secondary rounded overflow-hidden"><div className="h-full bg-gradient-gold" style={{ width: `${rsvpPct}%` }} /></div>
          <div className="text-[10px] text-foreground/50 mt-1">{rsvpPct}% de réponses</div>
        </Card>
        <Card icon={Wallet} label="Budget" value={`${stats.budget.spent.toLocaleString("fr-FR")} €`}>
          <div className="text-xs text-foreground/60 mt-1">sur {stats.budget.total.toLocaleString("fr-FR")} € prévus</div>
          <div className="mt-3 h-1 bg-secondary rounded overflow-hidden">
            <div className={`h-full ${budgetPct > 90 ? "bg-destructive" : budgetPct > 70 ? "bg-orange-500" : "bg-gradient-gold"}`} style={{ width: `${budgetPct}%` }} />
          </div>
        </Card>
        <Card icon={ListChecks} label="Tâches" value={`${stats.tasks.todo}`}>
          <div className="text-xs text-foreground/60 mt-1">restantes</div>
          {stats.tasks.late > 0 && <div className="text-xs text-destructive mt-1 font-medium">⚠ {stats.tasks.late} en retard</div>}
        </Card>
        <Card icon={AlertCircle} label="J-Day">
          {weddingDate ? (
            <>
              <div className="display text-xl">{format(weddingDate, "d MMM yyyy", { locale: fr })}</div>
              <div className="text-xs text-foreground/60 mt-1">{daysLeft} jours restants</div>
            </>
          ) : <div className="text-sm text-foreground/60">Date non définie</div>}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border p-6">
          <h3 className="display text-xl mb-6">Compte à rebours</h3>
          {weddingDate && <Countdown date={weddingDate} />}
        </div>
        <div className="bg-card border border-border p-6">
          <div className="flex items-center gap-2 mb-4"><Activity className="w-4 h-4 text-gold-dark" /><h3 className="display text-xl">Dernières activités</h3></div>
          {activities.length === 0 ? (
            <p className="text-sm text-foreground/60">Aucune activité pour le moment.</p>
          ) : (
            <ul className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {activities.map((a) => {
                const meta = ACTIVITY_META[a.type] || { icon: Activity, to: null };
                const Icon = meta.icon;
                const body = (
                  <>
                    <span className="mt-0.5 shrink-0 w-7 h-7 rounded-full bg-gold/15 flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.7} />
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-snug">{a.description}</span>
                      <span className="block text-xs text-foreground/50">
                        {activityActor(a, user?.id) && <span className="font-medium text-foreground/70">{activityActor(a, user?.id)} · </span>}
                        {formatDistanceToNow(parseISO(a.created_at), { addSuffix: true, locale: fr })}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={a.id} className="text-sm">
                    {meta.to ? (
                      <Link to={meta.to} className="flex gap-3 hover:text-gold-dark transition-colors">{body}</Link>
                    ) : (
                      <span className="flex gap-3">{body}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function Card({ icon: Icon, label, value, children }: any) {
  return (
    <div className="bg-card border border-border p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs uppercase tracking-widest text-foreground/60">{label}</span>
        <Icon className="w-4 h-4 text-gold-dark" strokeWidth={1.5} />
      </div>
      {value && <div className="display text-3xl">{value}</div>}
      {children}
    </div>
  );
}
