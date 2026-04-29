import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { TEMPLATES, FONT_PAIRS, PALETTES_BY_TEMPLATE } from "@/lib/templates";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Loader2, Upload, Check } from "lucide-react";

type WeddingRow = {
  id: string;
  slug: string;
  partner1_name: string;
  partner2_name: string;
  wedding_date: string | null;
  template_id: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  font_pair: string | null;
};

const Onboarding = () => {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [wedding, setWedding] = useState<WeddingRow | null>(null);

  const [templateId, setTemplateId] = useState("ivoire-sauge");
  const [palette, setPalette] = useState(PALETTES_BY_TEMPLATE.default[0]);
  const [fontPair, setFontPair] = useState("playfair-inter");
  const [ceremony, setCeremony] = useState("");
  const [reception, setReception] = useState("");
  const [welcome, setWelcome] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { nav("/connexion"); return; }
    supabase.from("weddings").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (!data) { toast.error("Aucun mariage trouvé"); nav("/inscription"); return; }
      setWedding(data as WeddingRow);
      if (data.template_id) setTemplateId(data.template_id);
    });
  }, [user, authLoading, nav]);

  const finish = async () => {
    if (!wedding || !user) return;
    setSaving(true);
    let photoUrl: string | null = null;
    try {
      if (photoFile) {
        const path = `${user.id}/${Date.now()}-${photoFile.name}`;
        const { error: upErr } = await supabase.storage.from("couple-photos").upload(path, photoFile);
        if (upErr) throw upErr;
        photoUrl = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from("weddings").update({
        template_id: templateId,
        primary_color: palette.primary,
        secondary_color: palette.secondary,
        font_pair: fontPair,
        ceremony_location: ceremony || null,
        reception_location: reception || null,
        welcome_message: welcome || null,
        ...(photoUrl ? { couple_photo_url: photoUrl } : {}),
      }).eq("id", wedding.id);
      if (error) throw error;
      toast.success("Votre espace est prêt ! Personnalisez votre mariage avant de publier.");
      nav("/dashboard");
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !wedding) {
    return <div className="min-h-screen flex items-center justify-center bg-ivory"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>;
  }

  const STEPS = ["Template", "Palette & polices", "Informations", "Activation"];

  return (
    <div className="min-h-screen bg-gradient-ivory">
      <header className="container-editorial py-8 flex items-center justify-between">
        <div className="italiana text-2xl tracking-wider">Noces de Cana</div>
        <div className="text-xs text-foreground/60 uppercase tracking-widest">Étape {step} / 4</div>
      </header>

      {/* Progress */}
      <div className="container-editorial mb-12">
        <div className="flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-px ${i < step ? "bg-gold" : "bg-border"} transition-all`} />
              <div className={`text-[10px] uppercase tracking-widest mt-2 ${i + 1 === step ? "text-gold-dark font-medium" : "text-foreground/40"}`}>{s}</div>
            </div>
          ))}
        </div>
      </div>

      <main className="container-editorial pb-24">
        {step === 1 && (
          <section className="animate-fade-up">
            <h1 className="display text-4xl md:text-5xl text-center mb-3">Choisissez votre univers</h1>
            <p className="text-center text-foreground/60 mb-12">10 templates conçus pour les plus grandes occasions</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(t.id)}
                  className={`group text-left transition-all ${templateId === t.id ? "ring-2 ring-gold-dark" : "hover:opacity-80"}`}
                >
                  <div className="aspect-[3/4] relative" style={{ backgroundColor: t.palette.secondary }}>
                    <div className="absolute inset-4 border" style={{ borderColor: t.palette.accent }}>
                      <div className="h-full flex flex-col items-center justify-center text-center p-2">
                        <div className="text-[8px] uppercase tracking-widest mb-2" style={{ color: t.palette.accent }}>Save the Date</div>
                        <div className="display text-sm" style={{ color: t.palette.primary }}>{wedding.partner1_name}</div>
                        <div className="italiana text-xs" style={{ color: t.palette.accent }}>&</div>
                        <div className="display text-sm" style={{ color: t.palette.primary }}>{wedding.partner2_name}</div>
                      </div>
                    </div>
                    {templateId === t.id && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-gradient-gold flex items-center justify-center">
                        <Check className="w-3 h-3 text-soft-black" />
                      </div>
                    )}
                  </div>
                  <div className="display mt-2 text-sm">{t.name}</div>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="animate-fade-up max-w-3xl mx-auto">
            <h1 className="display text-4xl md:text-5xl text-center mb-3">Couleurs & typographie</h1>
            <p className="text-center text-foreground/60 mb-12">Affinez l'esthétique de votre page</p>

            <div className="mb-12">
              <div className="eyebrow mb-4">Palette</div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {PALETTES_BY_TEMPLATE.default.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => setPalette(p)}
                    className={`p-4 transition-all ${palette.name === p.name ? "ring-2 ring-gold-dark" : "hover:scale-[1.02]"}`}
                    style={{ backgroundColor: p.secondary }}
                  >
                    <div className="flex gap-1 mb-2">
                      <span className="w-6 h-6" style={{ backgroundColor: p.primary }} />
                      <span className="w-6 h-6" style={{ backgroundColor: p.accent }} />
                    </div>
                    <div className="text-xs" style={{ color: p.primary }}>{p.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="eyebrow mb-4">Polices</div>
              <div className="grid md:grid-cols-3 gap-4">
                {FONT_PAIRS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFontPair(f.id)}
                    className={`p-6 bg-background text-center transition-all ${fontPair === f.id ? "ring-2 ring-gold-dark" : "hover:bg-secondary"}`}
                  >
                    <div style={{ fontFamily: f.heading }} className="text-2xl mb-1">Aa</div>
                    <div className="text-xs text-foreground/60">{f.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Live preview */}
            <div className="mt-12 p-12 text-center" style={{ backgroundColor: palette.secondary }}>
              <div style={{ color: palette.accent }} className="text-xs uppercase tracking-widest mb-3">Aperçu</div>
              <div style={{ color: palette.primary, fontFamily: FONT_PAIRS.find(f => f.id === fontPair)?.heading }} className="text-4xl">
                {wedding.partner1_name} <span style={{ color: palette.accent }} className="italiana">&</span> {wedding.partner2_name}
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="animate-fade-up max-w-2xl mx-auto space-y-6">
            <h1 className="display text-4xl md:text-5xl text-center mb-3">Quelques détails</h1>
            <p className="text-center text-foreground/60 mb-8">Vous pourrez tout modifier plus tard</p>

            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Lieu de la cérémonie</label>
              <input value={ceremony} onChange={(e) => setCeremony(e.target.value)} placeholder="Église Saint-Sulpice, Paris"
                className="w-full bg-background border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Lieu de la réception</label>
              <input value={reception} onChange={(e) => setReception(e.target.value)} placeholder="Château de Versailles"
                className="w-full bg-background border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Photo du couple</label>
              <label className="flex items-center justify-center gap-3 py-12 bg-background border-2 border-dashed border-border hover:border-gold-dark cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-foreground/50" />
                <span className="text-sm text-foreground/60">{photoFile ? photoFile.name : "Choisir une photo"}</span>
                <input type="file" accept="image/*" hidden onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Message d'accueil</label>
              <textarea value={welcome} onChange={(e) => setWelcome(e.target.value)} rows={4}
                placeholder="Nous avons hâte de partager ce jour avec vous…"
                className="w-full bg-background border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="animate-fade-up max-w-2xl mx-auto text-center">
            <div className="text-6xl mb-6">✦</div>
            <h1 className="display text-4xl md:text-5xl mb-4">Tout est prêt</h1>
            <p className="text-foreground/60 mb-12">Voici un résumé de votre configuration</p>
            <div className="bg-background p-8 text-left space-y-3 mb-12">
              <Row label="Couple" value={`${wedding.partner1_name} & ${wedding.partner2_name}`} />
              <Row label="URL" value={`nocesdecana.app/${wedding.slug}`} />
              <Row label="Template" value={TEMPLATES.find(t => t.id === templateId)?.name || ""} />
              <Row label="Palette" value={palette.name} />
              {ceremony && <Row label="Cérémonie" value={ceremony} />}
              {reception && <Row label="Réception" value={reception} />}
            </div>
            <button
              onClick={finish}
              disabled={saving}
              className="px-12 py-4 bg-gradient-gold text-soft-black text-sm tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50 inline-flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Lancer ma page de mariage
            </button>
          </section>
        )}

        {/* Nav */}
        <div className="flex justify-between mt-16">
          <button onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1} className="flex items-center gap-2 text-sm text-foreground/60 hover:text-soft-black disabled:opacity-30">
            <ChevronLeft className="w-4 h-4" /> Précédent
          </button>
          {step < 4 && (
            <button onClick={() => setStep(step + 1)} className="flex items-center gap-2 px-6 py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all">
              Continuer <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </main>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between py-2 border-b border-border last:border-0">
    <span className="text-xs uppercase tracking-widest text-foreground/50">{label}</span>
    <span className="text-sm text-soft-black">{value}</span>
  </div>
);

export default Onboarding;
