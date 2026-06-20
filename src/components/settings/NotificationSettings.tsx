import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useWebPush } from "@/hooks/useWebPush";
import { toast } from "sonner";
import { Bell, BellOff, Send } from "lucide-react";

const TYPES = [
  { key: "task_assigned", label: "Une tâche vous est attribuée" },
  { key: "task_updated", label: "Un membre fait avancer une tâche" },
  { key: "rsvp_received", label: "Un invité confirme sa présence" },
  { key: "reminders", label: "Rappels et échéances" },
] as const;

export function NotificationSettings() {
  const { user } = useAuth();
  const { supported, subscribed, permission, enable, test } = useWebPush();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("notification_preferences").select("*").eq("user_id", user.id).maybeSingle();
      if (data) setPrefs(data as any);
      else setPrefs({ task_assigned: true, task_updated: true, rsvp_received: true, reminders: true });
      setLoading(false);
    })();
  }, [user]);

  const update = async (key: string, value: boolean) => {
    setPrefs({ ...prefs, [key]: value });
    if (!user) return;
    await supabase.from("notification_preferences").upsert({ user_id: user.id, [key]: value } as any, { onConflict: "user_id" });
  };

  const activate = async () => {
    try { await enable(); toast.success("Notifications activées"); }
    catch (e: any) { toast.error(e.message); }
  };

  const sendTest = async () => {
    try { await test(); toast.success("Notification envoyée — vérifiez votre téléphone"); }
    catch (e: any) { toast.error(e.message || "Échec"); }
  };

  if (loading) return null;

  return (
    <div className="max-w-xl bg-card border border-border p-6 space-y-5">
      <div>
        <div className="display text-xl mb-1">Notifications</div>
        <p className="text-sm text-foreground/60">Recevez des notifications natives sur votre téléphone.</p>
      </div>

      {!supported && (
        <div className="text-xs text-foreground/60 bg-secondary/40 p-3 border border-border">
          Votre navigateur ne supporte pas les notifications push. Installez l'application sur votre téléphone pour les recevoir.
        </div>
      )}

      {supported && (
        <div className="flex flex-wrap gap-3">
          {!subscribed || permission !== "granted" ? (
            <button onClick={activate} className="px-5 py-2.5 bg-soft-black text-ivory text-xs uppercase tracking-widest flex items-center gap-2">
              <Bell className="w-4 h-4" /> Activer les notifications
            </button>
          ) : (
            <span className="px-4 py-2.5 bg-secondary text-xs uppercase tracking-widest flex items-center gap-2 text-gold-dark">
              <Bell className="w-4 h-4" /> Notifications actives
            </span>
          )}
          {subscribed && permission === "granted" && (
            <button onClick={sendTest} className="px-5 py-2.5 border border-border text-xs uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all flex items-center gap-2">
              <Send className="w-4 h-4" /> Tester
            </button>
          )}
        </div>
      )}

      <div className="border-t border-border pt-4 space-y-3">
        <div className="text-xs uppercase tracking-widest text-foreground/60">Je veux être notifié(e) quand…</div>
        {TYPES.map((t) => (
          <label key={t.key} className="flex items-center justify-between gap-3 cursor-pointer py-1">
            <span className="text-sm">{t.label}</span>
            <input type="checkbox" checked={!!prefs[t.key]} onChange={(e) => update(t.key, e.target.checked)} className="w-5 h-5 accent-gold" />
          </label>
        ))}
      </div>
    </div>
  );
}
