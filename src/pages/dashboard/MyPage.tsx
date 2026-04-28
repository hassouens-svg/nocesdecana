import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { TEMPLATES, FONT_PAIRS, PALETTES_BY_TEMPLATE } from "@/lib/templates";
import { Copy, Save, ExternalLink } from "lucide-react";
import { toast } from "sonner";

const SECTIONS = [
  { key: "story", label: "Notre histoire" },
  { key: "details", label: "Détails du mariage" },
  { key: "program", label: "Programme" },
  { key: "gallery", label: "Galerie" },
  { key: "guestbook", label: "Livre d'or" },
  { key: "donation", label: "Don / cagnotte" },
  { key: "faq", label: "FAQ" },
  { key: "travel", label: "Voyage / hébergements" },
  { key: "accommodations", label: "Hébergements" },
];

export default function MyPage() {
  const { wedding, refresh } = useWedding();
  const [f, setF] = useState<any>(null);

  useEffect(() => { if (wedding) setF({ ...wedding }); }, [wedding]);
  if (!wedding || !f) return null;

  const save = async () => {
    const { error } = await supabase.from("weddings").update({
      template_id: f.template_id, primary_color: f.primary_color, secondary_color: f.secondary_color, font_pair: f.font_pair,
      welcome_message: f.welcome_message, story_text: f.story_text, ceremony_location: f.ceremony_location, reception_location: f.reception_location,
      ceremony_time: f.ceremony_time, reception_time: f.reception_time, page_password: f.page_password || null,
      donation_url: f.donation_url || null, donation_text: f.donation_text || null, donation_button_label: f.donation_button_label || null,
      sections_enabled: f.sections_enabled,
    }).eq("id", wedding.id);
    if (error) toast.error(error.message); else { toast.success("Page enregistrée"); refresh(); }
  };

  const toggleSection = (key: string) => {
    setF({ ...f, sections_enabled: { ...(f.sections_enabled || {}), [key]: !(f.sections_enabled?.[key] !== false) } });
  };

  const copyLink = (path: string) => {
    navigator.clipboard.writeText(window.location.origin + path); toast.success("Lien copié");
  };

  return (
    <DashboardLayout title="Ma page publique">
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={() => copyLink(`/${wedding.slug}`)} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Copy className="w-4 h-4" /> Copier lien page</button>
        <button onClick={() => copyLink(`/${wedding.slug}/rsvp`)} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Copy className="w-4 h-4" /> Copier lien RSVP</button>
        <a href={`/${wedding.slug}`} target="_blank" rel="noreferrer" className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><ExternalLink className="w-4 h-4" /> Ouvrir la page</a>
        <button onClick={save} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2 uppercase tracking-widest"><Save className="w-4 h-4" /> Enregistrer</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Section title="Template">
            <div className="grid grid-cols-3 gap-3">
              {TEMPLATES.map(t => (
                <button key={t.id} onClick={() => setF({ ...f, template_id: t.id, primary_color: t.palette.primary, secondary_color: t.palette.secondary })}
                  className={`aspect-[3/4] p-3 border-2 ${f.template_id === t.id ? "border-gold-dark" : "border-transparent"}`} style={{ backgroundColor: t.palette.secondary }}>
                  <div className="display text-xs" style={{ color: t.palette.primary }}>{t.name}</div>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Palette">
            <div className="flex gap-3 flex-wrap">
              {PALETTES_BY_TEMPLATE.default.map(p => (
                <button key={p.name} onClick={() => setF({ ...f, primary_color: p.primary, secondary_color: p.secondary })}
                  className={`p-3 border-2 ${f.primary_color === p.primary ? "border-gold-dark" : "border-transparent"}`} style={{ backgroundColor: p.secondary }}>
                  <div className="flex gap-1 mb-1"><span className="w-5 h-5" style={{ backgroundColor: p.primary }} /><span className="w-5 h-5" style={{ backgroundColor: p.accent }} /></div>
                  <div className="text-xs" style={{ color: p.primary }}>{p.name}</div>
                </button>
              ))}
              <div className="flex items-center gap-2">
                <input type="color" value={f.primary_color || "#000"} onChange={e => setF({ ...f, primary_color: e.target.value })} className="w-10 h-10" />
                <span className="text-xs">Custom</span>
              </div>
            </div>
          </Section>

          <Section title="Polices">
            <div className="grid grid-cols-3 gap-3">
              {FONT_PAIRS.map(fp => (
                <button key={fp.id} onClick={() => setF({ ...f, font_pair: fp.id })} className={`p-4 border-2 text-center ${f.font_pair === fp.id ? "border-gold-dark" : "border-border"}`}>
                  <div style={{ fontFamily: fp.heading }} className="text-2xl">Aa</div>
                  <div className="text-xs">{fp.name}</div>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Sections actives">
            <div className="grid grid-cols-2 gap-2">
              {SECTIONS.map(s => {
                const active = f.sections_enabled?.[s.key] !== false;
                return (
                  <label key={s.key} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={active} onChange={() => toggleSection(s.key)} /> {s.label}
                  </label>
                );
              })}
            </div>
          </Section>

          <Section title="Contenu">
            <input value={f.welcome_message || ""} onChange={e => setF({ ...f, welcome_message: e.target.value })} placeholder="Message d'accueil" className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <textarea value={f.story_text || ""} onChange={e => setF({ ...f, story_text: e.target.value })} placeholder="Notre histoire" rows={4} className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <input value={f.ceremony_location || ""} onChange={e => setF({ ...f, ceremony_location: e.target.value })} placeholder="Lieu cérémonie" className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <input value={f.reception_location || ""} onChange={e => setF({ ...f, reception_location: e.target.value })} placeholder="Lieu réception" className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <div className="grid grid-cols-2 gap-2">
              <input value={f.ceremony_time || ""} onChange={e => setF({ ...f, ceremony_time: e.target.value })} placeholder="Heure cérémonie" className="bg-card border border-border py-2 px-3" />
              <input value={f.reception_time || ""} onChange={e => setF({ ...f, reception_time: e.target.value })} placeholder="Heure réception" className="bg-card border border-border py-2 px-3" />
            </div>
          </Section>

          <Section title="Don / cagnotte">
            <input value={f.donation_text || ""} onChange={e => setF({ ...f, donation_text: e.target.value })} placeholder="Texte de présentation" className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <input value={f.donation_button_label || ""} onChange={e => setF({ ...f, donation_button_label: e.target.value })} placeholder="Label bouton" className="w-full bg-card border border-border py-2 px-3 mb-2" />
            <input value={f.donation_url || ""} onChange={e => setF({ ...f, donation_url: e.target.value })} placeholder="URL externe (PayPal, Leetchi…)" className="w-full bg-card border border-border py-2 px-3" />
          </Section>

          <Section title="Mot de passe (optionnel)">
            <input value={f.page_password || ""} onChange={e => setF({ ...f, page_password: e.target.value })} placeholder="Laisser vide pour public" className="w-full bg-card border border-border py-2 px-3" />
          </Section>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="bg-card border border-border overflow-hidden">
            <div className="p-3 bg-secondary text-xs uppercase tracking-widest text-foreground/60 flex justify-between">
              <span>Aperçu live</span>
              <a href={`/${wedding.slug}`} target="_blank" rel="noreferrer" className="text-gold-dark">Ouvrir ↗</a>
            </div>
            <iframe src={`/${wedding.slug}?preview=1`} className="w-full h-[700px] bg-white" title="Aperçu" />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Section({ title, children }: any) {
  return (
    <div className="bg-card border border-border p-5">
      <h3 className="display text-lg mb-4">{title}</h3>
      {children}
    </div>
  );
}
