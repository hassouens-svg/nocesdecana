import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INVITATION_TEMPLATES, getInvitationTemplate } from "@/invitations/registry";
import { InvitationRenderer } from "@/invitations/InvitationRenderer";
import { SAMPLE_WEDDING, toWeddingData } from "@/invitations/mapWedding";
import { INVITATION_FONTS, resolveTheme } from "@/invitations/theme";
import type { InvitationTheme } from "@/invitations/types";

const OG_BASE = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/og-wedding`;

function Thumb({ id, data, theme }: { id: string; data: any; theme?: unknown }) {
  const t = getInvitationTemplate(id)!;
  return (
    <div className="relative w-[188px] h-[340px] overflow-hidden rounded-xl border border-border bg-muted mx-auto">
      <div className="absolute top-0 left-0 w-[375px] origin-top-left scale-[0.5] motion-safe:animate-inv-thumb">
        <InvitationRenderer template={t} data={data} themeOverrides={theme} preview />
      </div>
    </div>
  );
}

export default function InvitationTemplates() {
  const { wedding, refresh } = useWedding();
  const w = wedding as any;
  const [theme, setTheme] = useState<InvitationTheme | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const current = getInvitationTemplate(w?.invitation_template);
  const [guests, setGuests] = useState<{ id: string; first_name: string; last_name: string | null; access_token: string }[]>([]);
  const [guestToken, setGuestToken] = useState("");
  useEffect(() => {
    if (!w?.id) return;
    supabase.from("guests").select("id, first_name, last_name, access_token").eq("wedding_id", w.id).order("first_name")
      .then(({ data }) => setGuests((data as any) || []));
  }, [w?.id]);

  useEffect(() => {
    if (current) setTheme(resolveTheme(current.defaultTheme, w?.invitation_theme));
  }, [current?.id, w?.invitation_theme]);

  const data = useMemo(() => (w ? { ...SAMPLE_WEDDING, ...toWeddingData(w), guest_name: "Paul" } : SAMPLE_WEDDING), [w]);

  const save = async (patch: Record<string, unknown>, key: string, msg: string) => {
    if (!w) return;
    setSaving(key);
    const { error } = await supabase.from("weddings").update(patch as any).eq("id", w.id);
    setSaving(null);
    if (error) return toast.error("Enregistrement impossible, réessayez.");
    toast.success(msg);
    refresh?.();
  };

  const link = w ? `${window.location.origin}/invitation/${w.slug}` : "";
  const shareLink = w ? `${OG_BASE}?slug=${encodeURIComponent(w.slug)}&type=invitation${guestToken ? `&guest=${encodeURIComponent(guestToken)}` : ""}` : "";

  return (
    <DashboardLayout title="Choisir mon template">
      <div className="max-w-5xl mx-auto space-y-8">
        <p className="text-sm text-muted-foreground">Choisissez le modèle animé de votre invitation. Tous les modèles utilisent les mêmes informations (noms, date, lieux, programme, photos…).</p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {INVITATION_TEMPLATES.map((t) => {
            const active = current?.id === t.id;
            return (
              <div key={t.id} className={`rounded-2xl border p-4 space-y-3 bg-card ${active ? "border-primary ring-2 ring-primary/30" : "border-border"}`}>
                <Thumb id={t.id} data={data} theme={active ? w?.invitation_theme : undefined} />
                <div>
                  <div className="font-medium">{t.name}</div>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </div>
                <Button variant="outline" className="w-full" asChild><a href={`/invitation-apercu/${t.id}`} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4" /> Voir en grand</a></Button>
                <Button className="w-full" disabled={active || saving === t.id}
                  onClick={() => save({ invitation_template: t.id, invitation_theme: {} }, t.id, `Modèle « ${t.name} » activé`)}>
                  {saving === t.id ? <Loader2 className="w-4 h-4 animate-spin" /> : active ? <><Check className="w-4 h-4" /> Utilisé</> : "Utiliser"}
                </Button>
              </div>
            );
          })}
        </div>

        {current && theme && (
          <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-medium">Couleurs et polices</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {([["primary", "Couleur principale"], ["secondary", "Couleur de fond"], ["accent", "Couleur d'accent"]] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-3 text-sm">
                  <input type="color" value={theme[k]} onChange={(e) => setTheme({ ...theme, [k]: e.target.value })} className="w-10 h-10 rounded border border-border" />
                  {l}
                </label>
              ))}
              {([["headingFont", "Police des titres"], ["bodyFont", "Police du texte"]] as const).map(([k, l]) => (
                <label key={k} className="text-sm space-y-1">
                  <span>{l}</span>
                  <select value={theme[k]} onChange={(e) => setTheme({ ...theme, [k]: e.target.value })} className="w-full h-10 rounded-md border border-input bg-background px-2">
                    {INVITATION_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Le texte passe automatiquement en clair ou en foncé selon vos couleurs pour rester lisible.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => save({ invitation_theme: theme }, "theme", "Couleurs enregistrées")} disabled={saving === "theme"}>Enregistrer</Button>
              <Button variant="outline" onClick={() => setTheme(current.defaultTheme)}><RotateCcw className="w-4 h-4" /> Couleurs d'origine</Button>
            </div>

            <div className="border-t border-border pt-4 space-y-2 text-sm">
              <div className="font-medium">Liens</div>
              <p className="text-xs text-muted-foreground">Choisissez un invité pour copier son lien personnel (« Cher Paul, … »). Ce lien affiche un bel aperçu dans WhatsApp.</p>
              <select value={guestToken} onChange={(e) => setGuestToken(e.target.value)} className="w-full sm:w-80 h-10 rounded-md border border-input bg-background px-2">
                <option value="">Lien général (sans prénom)</option>
                {guests.map((g) => <option key={g.id} value={g.access_token}>{g.first_name} {g.last_name || ""}</option>)}
              </select>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => { navigator.clipboard.writeText(shareLink); toast.success("Lien avec aperçu copié"); }}><Copy className="w-4 h-4" /> Copier le lien</Button>
                <Button variant="outline" asChild><a href={guestToken ? `${link}?guest=${encodeURIComponent(guestToken)}` : link} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4" /> Voir mon invitation</a></Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
