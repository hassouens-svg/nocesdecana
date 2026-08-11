import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Save, Bell, Send } from "lucide-react";
import { useWebPush } from "@/hooks/useWebPush";

export default function AdminConfig() {
  const [cfg, setCfg] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { supported, subscribed, permission, enable, test } = useWebPush();

  const activatePush = async () => {
    try { await enable(); toast.success("Notifications activées"); }
    catch (e: any) { toast.error(e?.message || "Erreur"); }
  };
  const testPush = async () => {
    try { await test(); toast.success("Notification envoyée — vérifiez votre téléphone"); }
    catch (e: any) { toast.error(e?.message || "Échec"); }
  };

  useEffect(() => { (async () => {
    const { data } = await supabase.from("platform_config").select("*").limit(1).maybeSingle();
    setCfg(data);
  })(); }, []);

  async function save() {
    if (!cfg) return;
    setSaving(true);
    const { error } = await supabase.from("platform_config").update({
      support_email: cfg.support_email, cgu_text: cfg.cgu_text, privacy_text: cfg.privacy_text,
      signups_enabled: cfg.signups_enabled, maintenance_mode: cfg.maintenance_mode,
      maintenance_message: cfg.maintenance_message, plan_limits: cfg.plan_limits,
      checklist_template_enabled: !!cfg.checklist_template_enabled,
      welcome_video_enabled: !!cfg.welcome_video_enabled,
    }).eq("id", cfg.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Configuration enregistrée");
  }

  if (!cfg) return <AdminLayout title="Configuration"><Loader2 className="w-5 h-5 animate-spin" /></AdminLayout>;

  return (
    <AdminLayout title="Configuration de la plateforme">
      <div className="max-w-3xl space-y-6">
        <Section title="Général">
          <Label>Email de contact & notifications</Label>
          <Input value={cfg.support_email || ""} onChange={(v) => setCfg({ ...cfg, support_email: v })} />
          <p className="text-xs text-slate-500 mt-1">Cette adresse reçoit les messages du formulaire « Nous contacter » du site et les alertes (nouveaux comptes mariage, sessions démo).</p>

          <div className="flex items-center gap-2 mt-4">
            <input type="checkbox" checked={cfg.signups_enabled} onChange={(e) => setCfg({ ...cfg, signups_enabled: e.target.checked })} />
            <span className="text-sm">Inscriptions publiques activées</span>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={cfg.maintenance_mode} onChange={(e) => setCfg({ ...cfg, maintenance_mode: e.target.checked })} />
            <span className="text-sm">Mode maintenance</span>
          </div>
          {cfg.maintenance_mode && (
            <textarea value={cfg.maintenance_message || ""} onChange={(e) => setCfg({ ...cfg, maintenance_message: e.target.value })} rows={3}
              placeholder="Message affiché aux visiteurs" className="mt-2 w-full border border-slate-300 rounded px-3 py-2 text-sm" />
          )}

          <div className="flex items-center gap-2 mt-4">
            <input type="checkbox" checked={!!cfg.checklist_template_enabled} onChange={(e) => setCfg({ ...cfg, checklist_template_enabled: e.target.checked })} />
            <span className="text-sm">Afficher le bouton « Checklist type » dans le module Tâches des couples</span>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={!!cfg.welcome_video_enabled} onChange={(e) => setCfg({ ...cfg, welcome_video_enabled: e.target.checked })} />
            <span className="text-sm">Afficher la vidéo de bienvenue (Aïcha) dans le pop-up d'accueil du site</span>
          </div>
        </Section>

        <Section title="Limites par plan (nombre d'invités max)">
          <div className="grid grid-cols-3 gap-3">
            {(["free","essentiel","premium"] as const).map(p => (
              <div key={p}>
                <Label>{p}</Label>
                <Input type="number" value={String(cfg.plan_limits?.[p] || 0)}
                  onChange={(v) => setCfg({ ...cfg, plan_limits: { ...cfg.plan_limits, [p]: Number(v) } })} />
              </div>
            ))}
          </div>
        </Section>

        <Section title="Conditions générales d'utilisation">
          <textarea value={cfg.cgu_text || ""} onChange={(e) => setCfg({ ...cfg, cgu_text: e.target.value })} rows={8}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono" />
        </Section>

        <Section title="Politique de confidentialité">
          <textarea value={cfg.privacy_text || ""} onChange={(e) => setCfg({ ...cfg, privacy_text: e.target.value })} rows={8}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono" />
        </Section>

        <Section title="Notifications push admin">
          <p className="text-xs text-slate-500 mb-3">Activez les notifications pour recevoir des alertes en temps réel sur ce navigateur / appareil.</p>
          {!supported ? (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded p-3">
              Votre navigateur ne supporte pas les notifications push. Sur iPhone, installez l'application (Ajouter à l'écran d'accueil) puis ouvrez-la pour activer.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {!subscribed || permission !== "granted" ? (
                <button onClick={activatePush} className="px-4 py-2 bg-slate-900 text-white text-xs rounded flex items-center gap-2 hover:bg-slate-800">
                  <Bell className="w-4 h-4" /> Activer les notifications
                </button>
              ) : (
                <span className="px-3 py-2 bg-emerald-50 text-emerald-700 text-xs rounded flex items-center gap-2">
                  <Bell className="w-4 h-4" /> Notifications actives
                </span>
              )}
              {subscribed && permission === "granted" && (
                <button onClick={testPush} className="px-4 py-2 border border-slate-300 text-xs rounded flex items-center gap-2 hover:bg-slate-50">
                  <Send className="w-4 h-4" /> Envoyer un test
                </button>
              )}
            </div>
          )}
        </Section>

        <button onClick={save} disabled={saving} className="bg-slate-900 text-white px-5 py-2.5 rounded text-sm hover:bg-slate-800 flex items-center gap-2 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Enregistrer
        </button>
      </div>
    </AdminLayout>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded p-6">
      <h2 className="text-sm font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}
function Label({ children }: { children: React.ReactNode }) { return <label className="text-xs uppercase tracking-widest text-slate-500">{children}</label>; }
function Input({ value, onChange, type = "text" }: { value: string; onChange: (v: string) => void; type?: string }) {
  return <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm" />;
}
