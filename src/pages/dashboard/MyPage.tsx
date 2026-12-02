import lovusThumb from "@/assets/lovus/hero-2.jpg";
import lovusThumb2 from "@/assets/lovus/bride.jpg";
import lovusCurtainThumb from "@/assets/lovus/curtains.asset.json";
import { INVITATION_TEMPLATES, isLovus } from "@/invitations/registry";
import { LovusEditorPanel } from "@/pages/dashboard/LovusEditor";
import { useState, useEffect, useRef, useMemo } from "react";
import { mergePageDraft } from "@/lib/pageDraft";
import { ENVELOPE_REVEALS, ENVELOPE_CARD_RATIO, envelopeInitials, envelopeNames, envelopeReveal } from "@/lib/envelope";
import { FitPhoto } from "@/components/public/FitPhoto";
import { HexColorInput } from "@/components/dashboard/HexColorInput";
import RichTextEditor from "@/components/dashboard/RichTextEditor";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { TEMPLATES, FONT_PAIRS, PALETTES_BY_TEMPLATE } from "@/lib/templates";
import { TemplateCard } from "@/components/dashboard/TemplateCard";
import { ImageUploadField } from "@/components/dashboard/ImageUploadField";
import { Copy, Save, ExternalLink, Plus, Trash2, Image as ImageIcon, Mail, RefreshCw, MapPin, Upload, Share2, Mic, Square, Globe2, Shirt as ShirtIcon, Search } from "lucide-react";
import { toast } from "sonner";
import { extractPaletteFromImage, nameFromHex, hexFromName } from "@/lib/colorNames";
import { DOT_PROPOSALS, FAMILIES_PROPOSALS, PROGRAM_PROPOSALS, DRESSCODE_PROPOSALS } from "@/lib/textProposals";

const SECTIONS = [
  { key: "story", label: "Notre histoire" },
  { key: "details", label: "Détails du mariage" },
  { key: "program", label: "Programme" },
  { key: "gallery", label: "Galerie" },
  { key: "guestbook", label: "Livre d'or" },
  { key: "donation", label: "Don / cagnotte" },
  { key: "accommodations", label: "Hébergements" },
];

const TABS = [
  { id: "design", label: "Design" },
  { id: "images", label: "Images" },
  { id: "ambiance", label: "Ambiance" },
  { id: "content", label: "Contenu" },
  { id: "program", label: "Programme & Lieux" },
  { id: "stay", label: "Hébergements" },
  { id: "info", label: "Infos & dress code" },
  { id: "rsvp", label: "Questions RSVP" },
  { id: "options", label: "Options" },
];

export default function MyPage() {
  const { wedding, refresh } = useWedding();
  const [f, setF] = useState<any>(null);
  const [tab, setTab] = useState("design");
  const [previewMode, setPreviewMode] = useState<"site" | "envelope">("site");
  const [editingEnvelope, setEditingEnvelope] = useState(false);
  const serverDraft = useRef<Record<string, any> | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const cardFileRef = useRef<HTMLInputElement>(null);
  const [cardUploading, setCardUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<any>(null);

  const uploadMusicBlob = async (blob: Blob, filename: string, contentType: string) => {
    if (!wedding) return;
    if (blob.size > 50 * 1024 * 1024) { toast.error("Fichier trop lourd (max 50 Mo)"); return; }
    const path = `${wedding.id}/music-${Date.now()}-${filename}`;
    const { error } = await supabase.storage.from("couple-photos").upload(path, blob, { upsert: true, contentType });
    if (error) { toast.error(error.message); return; }
    const publicUrl = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
    setF((prev: any) => ({ ...prev, music_url: publicUrl, music_enabled: true }));
    toast.success("Musique importée");
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        clearInterval(recTimerRef.current);
        setRecording(false);
        setRecSeconds(0);
        const type = rec.mimeType || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunks, { type });
        await uploadMusicBlob(blob, `enregistrement.${ext}`, type);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setRecSeconds(0);
      recTimerRef.current = setInterval(() => {
        setRecSeconds(s => {
          const n = s + 1;
          if (n >= 15) { try { rec.state !== "inactive" && rec.stop(); } catch {} }
          return n;
        });
      }, 1000);
    } catch (err: any) {
      toast.error("Accès micro refusé");
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  };

  useEffect(() => {
    if (!wedding) return;
    const incoming = { ...wedding, accommodations: wedding.accommodations || [], program_items: wedding.program_items || [], rsvp_questions: wedding.rsvp_questions || [], palette_colors: wedding.palette_colors || [] };
    const previous = serverDraft.current;
    setF((current: any) => mergePageDraft(current, previous, incoming));
    serverDraft.current = incoming;
  }, [wedding]);

  // Auto-refresh preview iframe when key visual fields change (debounced + auto-saved draft)
  const visualKey = useMemo(() => f ? `${f.template_id}|${f.primary_color}|${f.secondary_color}|${f.font_pair}|${f.hero_image_url}|${f.envelope_intro_enabled}|${f.envelope_message}|${f.envelope_monogram}|${f.story_image_url}|${f.ceremony_image_url}|${f.reception_image_url}|${f.closing_image_url}|${f.photo_shape}|${f.program_style}|${JSON.stringify(f.section_images || {})}|${f.music_enabled}|${f.music_url}|${f.music_autoplay}|${f.music_loop}|${f.effects_hearts}|${f.effects_petals}|${f.effects_confetti}|${f.floating_photos_enabled}|${(f.floating_photos||[]).join(',')}` : "", [f]);
  useEffect(() => {
    if (!f || !wedding) return;
    const handle = setTimeout(async () => {
      // Persist visual changes silently so the iframe reflects them on reload
      await supabase.from("weddings").update({
        template_id: f.template_id,
        primary_color: f.primary_color,
        secondary_color: f.secondary_color,
        font_pair: f.font_pair,
        hero_image_url: f.hero_image_url || null,
        story_image_url: f.story_image_url || null,
        ceremony_image_url: f.ceremony_image_url || null,
        reception_image_url: f.reception_image_url || null,
        closing_image_url: f.closing_image_url || null,
        envelope_intro_enabled: !!f.envelope_intro_enabled,
        photo_shape: f.photo_shape || 'square',
        program_style: f.program_style || 'timeline',
        section_images: f.section_images || {},
        music_enabled: !!f.music_enabled,
        music_url: f.music_url || null,
        music_autoplay: f.music_autoplay !== false,
        music_loop: f.music_loop !== false,
        music_title: f.music_title || null,
        effects_hearts: !!f.effects_hearts,
        effects_petals: !!f.effects_petals,
        effects_confetti: !!f.effects_confetti,
        floating_photos_enabled: !!f.floating_photos_enabled,
        floating_photos: f.floating_photos || [],
      }).eq("id", wedding.id);
      setPreviewKey(k => k + 1);
    }, 700);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visualKey]);

  if (!wedding || !f) return null;

  /** Choosing a site template switches off any animated invitation template, otherwise the animated one keeps showing. */
  const pickSiteTemplate = async (t: (typeof TEMPLATES)[number]) => {
    const hadAnimated = !!(f.invitation_template || (wedding as any).invitation_template);
    setF({ ...f, template_id: t.id, primary_color: t.palette.primary, secondary_color: t.palette.secondary, font_pair: t.fontPair, invitation_template: null });
    if (!hadAnimated) return;
    const { error } = await supabase.from("weddings").update({ invitation_template: null } as any).eq("id", wedding.id);
    if (error) toast.error("Impossible d'enregistrer");
    else { refresh(); setPreviewKey((k) => k + 1); toast.success(`${t.name} choisi : enregistrez la page pour appliquer ses couleurs`); }
  };

  const save = async () => {
    const { error } = await supabase.from("weddings").update({
      template_id: f.template_id, primary_color: f.primary_color, secondary_color: f.secondary_color, font_pair: f.font_pair,
      welcome_message: f.welcome_message, story_text: f.story_text,
      ceremony_location: f.ceremony_location, reception_location: f.reception_location,
      ceremony_address: f.ceremony_address, reception_address: f.reception_address,
      ceremony_time: f.ceremony_time, reception_time: f.reception_time,
      page_password: f.page_password || null,
      donation_url: f.donation_url || null, donation_text: f.donation_text || null, donation_button_label: f.donation_button_label || null,
      sections_enabled: f.sections_enabled,
      hero_image_url: f.hero_image_url || null,
      story_image_url: f.story_image_url || null,
      ceremony_image_url: f.ceremony_image_url || null,
      reception_image_url: f.reception_image_url || null,
      closing_image_url: f.closing_image_url || null,
      dress_code: f.dress_code || null, color_palette_text: f.color_palette_text || null, welcome_notes: f.welcome_notes || null,
      accommodations: f.accommodations,
      program_items: f.program_items,
      rsvp_questions: f.rsvp_questions,
      palette_colors: f.palette_colors || [],
      palette_image_url: f.palette_image_url || null,
      envelope_intro_enabled: !!f.envelope_intro_enabled,
      envelope_message: f.envelope_message ?? null,
      envelope_monogram: f.envelope_monogram || null,
      envelope_names: f.envelope_names?.trim() || null,
      envelope_card_image_url: f.envelope_card_image_url || null,
      envelope_reveal: envelopeReveal(f.envelope_reveal),
      photo_shape: f.photo_shape || 'square',
      program_style: f.program_style || 'timeline',
      section_images: f.section_images || {},
      is_traditional_african: !!f.is_traditional_african,
      curtain_enabled: !!f.curtain_enabled,
      curtain_style: f.curtain_style || 'wax',
      african_dot_text: f.african_dot_text || null,
      african_families_text: f.african_families_text || null,
      african_dresscode_text: f.african_dresscode_text || null,
      african_pagne_image_url: f.african_pagne_image_url || null,
      african_program_text: f.african_program_text || null,
      african_ambiance_images: f.african_ambiance_images || [],
      theme_color_query: f.theme_color_query || null,
    }).eq("id", wedding.id);
    if (error) toast.error(error.message); else { toast.success("Page enregistrée"); refresh(); }
  };

  const toggleSection = (key: string) => setF({ ...f, sections_enabled: { ...(f.sections_enabled || {}), [key]: !(f.sections_enabled?.[key] !== false) } });
  const saveEnvelope = async () => {
    const { error } = await supabase.from("weddings").update({
      envelope_message: f.envelope_message ?? "",
      envelope_monogram: f.envelope_monogram?.trim() || null,
      envelope_names: f.envelope_names?.trim() || null,
      envelope_card_image_url: f.envelope_card_image_url || null,
      envelope_reveal: envelopeReveal(f.envelope_reveal),
    }).eq("id", wedding.id);
    if (error) { toast.error("Enregistrement de l'enveloppe impossible"); return; }
    toast.success("Enveloppe enregistrée");
    setPreviewKey(k => k + 1);
  };
  const copyLink = (path: string) => { navigator.clipboard.writeText(window.location.origin + path); toast.success("Lien copié"); };
  const shareUrl = () => `${window.location.origin}/${wedding.slug}`;
  const copyShareLink = () => { navigator.clipboard.writeText(shareUrl()); toast.success("Lien copié"); };
  const nativeShare = async () => {
    const url = shareUrl();
    const title = `${wedding.partner1_name} & ${wedding.partner2_name} — Mariage`;
    const text = `Vous êtes invité·e au mariage de ${wedding.partner1_name} & ${wedding.partner2_name} 💍`;
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      try { await (navigator as any).share({ title, text, url }); return; } catch { /* annulé */ }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Lien copié");
  };

  const uploadEnvelopeCard = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) { toast.error("Image trop lourde (15 Mo maximum)"); return; }
    setCardUploading(true);
    const path = `${wedding.id}/envelope-card-${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true, contentType: file.type });
    setCardUploading(false);
    if (error) { toast.error("Envoi de la photo impossible"); return; }
    const url = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
    setF({ ...f, envelope_card_image_url: url });
    toast.success("Carte ajoutée — cliquez sur « Enregistrer l'enveloppe »");
  };

  const uploadHero = async (file: File) => {
    const path = `${wedding.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
    if (error) { toast.error(error.message); return; }
    const url = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
    setF({ ...f, hero_image_url: url });
    toast.success("Photo téléchargée — n'oublie pas d'enregistrer");
  };

  return (
    <DashboardLayout title="Ma page publique">
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={nativeShare} className="px-4 py-2 bg-gold-dark text-ivory text-sm flex items-center gap-2"><Share2 className="w-4 h-4" /> Partager</button>
        <button onClick={copyShareLink} className="px-4 py-2 border border-gold-dark bg-card text-sm flex items-center gap-2 text-gold-dark"><Copy className="w-4 h-4" /> Copier le lien</button>
        <button onClick={() => copyLink(`/${wedding.slug}/rsvp`)} className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><Copy className="w-4 h-4" /> Lien RSVP</button>
        <a href={`/${wedding.slug}`} target="_blank" rel="noreferrer" className="px-4 py-2 border border-border bg-card text-sm flex items-center gap-2"><ExternalLink className="w-4 h-4" /> Ouvrir</a>
        <button onClick={save} className="ml-auto px-6 py-2 bg-soft-black text-ivory text-sm flex items-center gap-2 uppercase tracking-widest"><Save className="w-4 h-4" /> Enregistrer</button>
      </div>

      {/* Mode switch : Standard vs Traditionnel africain — visible uniquement si autorisé par l'admin
          (ou si le mode est déjà actif, pour pouvoir revenir au standard) */}
      {((wedding as any).traditional_enabled || f.is_traditional_african) && (
      <div className="mb-6 border border-border bg-card p-3 flex flex-wrap items-center gap-3">
        <Globe2 className="w-4 h-4 text-gold-dark" />
        <span className="text-xs uppercase tracking-widest text-foreground/60">Style de la page</span>
        <div className="inline-flex border border-border overflow-hidden">
          <button
            onClick={async () => {
              setF({ ...f, is_traditional_african: false });
              await supabase.from("weddings").update({ is_traditional_african: false }).eq("id", wedding.id);
              setPreviewKey(k => k + 1);
            }}
            className={`px-4 py-1.5 text-xs uppercase tracking-widest ${!f.is_traditional_african ? "bg-gold-dark text-ivory" : "bg-transparent text-foreground/60"}`}
          >Standard</button>
          <button
            onClick={async () => {
              setF({ ...f, is_traditional_african: true });
              await supabase.from("weddings").update({ is_traditional_african: true }).eq("id", wedding.id);
              setPreviewKey(k => k + 1);
              setTab("african");
            }}
            className={`px-4 py-1.5 text-xs uppercase tracking-widest ${f.is_traditional_african ? "bg-gold-dark text-ivory" : "bg-transparent text-foreground/60"}`}
          >Traditionnel africain</button>
        </div>
        {f.is_traditional_african && (
          <span className="text-[11px] text-foreground/60">Un nouvel onglet <strong>Traditionnel</strong> est disponible ci-dessous (Dot, Familles, Pagne, Programme, Ambiance).</span>
        )}
      </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
        <div>
          <div className="flex flex-wrap gap-1 mb-4 border-b border-border">
            {[...TABS, ...(f.is_traditional_african ? [{ id: "african", label: "Traditionnel" }] : [])].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`px-3 py-2 text-xs uppercase tracking-widest border-b-2 -mb-px ${tab === t.id ? "border-gold-dark text-foreground" : "border-transparent text-foreground/50 hover:text-foreground"}`}>{t.label}</button>
            ))}
          </div>

          {tab === "design" && (
            <div className="space-y-5">
              <Section title="Templates standards (inclus)">
                <p className="text-xs text-foreground/60 mb-3">Cliquez « Aperçu » pour voir le rendu complet sans rien sauvegarder.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TEMPLATES.filter(t => t.tier !== 'premium').map(t => (
                    <TemplateCard
                      key={t.id}
                      template={t}
                      selected={!f.invitation_template && f.template_id === t.id}
                      onSelect={() => pickSiteTemplate(t)}
                      onPreview={() => window.open(`/${wedding.slug}?template=${t.id}&intro=0`, '_blank')}
                    />
                  ))}
                </div>
              </Section>

              <Section title="✨ Templates Premium (haute couture, photo plein écran)">
                <div className="mb-3 border border-gold/40 bg-gold/5 p-3 text-xs text-foreground/70">
                  📸 <strong>Les photos des modèles ne sont que des exemples.</strong> Dès que vous choisissez un template, ce sont <strong>vos propres photos</strong>, vos prénoms, votre date et vos couleurs qui s'affichent — vous pouvez les remplacer à tout moment dans l'onglet « Images ».
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {INVITATION_TEMPLATES.map((t) => {
                    const active = (wedding as any).invitation_template === t.id;
                    const thumb = t.id === "lovus-2" ? lovusThumb2 : t.id === "lovus-3" ? lovusCurtainThumb.url : lovusThumb;
                    return (
                  <div key={t.id} className={`border ${active ? "border-gold-dark ring-2 ring-gold-dark" : "border-border"} bg-card flex flex-col`}>
                    {t.id === "royal-elegance" ? (
                    <div className="relative aspect-[3/4] overflow-hidden flex items-center justify-center" style={{ background: "#FAF6EE" }}>
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold tracking-widest bg-gold text-primary-foreground">{active ? "ACTIF" : "PREMIUM"}</span>
                      <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg" style={{ background: "radial-gradient(circle at 35% 30%, #E6C886, #C9A45C 55%, #8E6C2E)" }}>
                        <span style={{ fontFamily: "Pinyon Script", color: "#3B2F2A", fontSize: 26 }}>{envelopeInitials(wedding.partner1_name, wedding.partner2_name, wedding.envelope_monogram)}</span>
                      </div>
                      <div className="absolute bottom-4 inset-x-0 text-center px-2">
                        <div className="text-[9px] tracking-[0.3em]" style={{ color: "#C9A45C" }}>ENVELOPPE ANIMÉE</div>
                        <div style={{ fontFamily: "Pinyon Script", color: "#3B2F2A", fontSize: 24 }}>{t.name}</div>
                      </div>
                    </div>
                    ) : (
                    <div className="relative aspect-[3/4] overflow-hidden">
                      <img src={thumb} alt={t.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-foreground/40" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold tracking-widest bg-gold text-primary-foreground">{active ? "ACTIF" : "NOUVEAU"}</span>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-background px-2">
                        <div className="text-[9px] tracking-[0.3em]">SITE DE MARIAGE</div>
                        <div style={{ fontFamily: "Allura", fontSize: 34 }}>{t.name}</div>
                        <div className="text-[10px] leading-snug mt-1 opacity-90 hidden sm:block">{t.description}</div>
                      </div>
                    </div>
                    )}
                    <div className="p-2 flex flex-wrap gap-1 justify-between items-center">
                      <button onClick={() => window.open(active ? `/${wedding.slug}` : `/invitation-apercu/${t.id}`, "_blank")} className="text-[11px] uppercase tracking-widest border border-gold-dark px-2 py-1">Aperçu</button>
                      {!active && <button onClick={async () => {
                        const { error } = await supabase.from("weddings").update({ invitation_template: t.id } as any).eq("id", wedding.id);
                        if (error) toast.error("Impossible d'enregistrer"); else { setF({ ...f, invitation_template: t.id }); refresh(); setPreviewKey((k) => k + 1); toast.success(`${t.name} activé : vos personnalisations sont conservées`); }
                      }} className="text-[11px] uppercase tracking-widest bg-foreground text-background px-2 py-1">Utiliser</button>}
                      {active && <button onClick={async () => {
                        await supabase.from("weddings").update({ invitation_template: null } as any).eq("id", wedding.id);
                        setF({ ...f, invitation_template: null }); refresh(); setPreviewKey((k) => k + 1); toast.success("Retour au template standard");
                      }} className="text-[11px] uppercase tracking-widest border border-border px-2 py-1">Ne plus utiliser</button>}
                    </div>
                  </div>
                    );
                  })}
                  {TEMPLATES.filter(t => t.tier === 'premium').map(t => (
                    <TemplateCard
                      key={t.id}
                      template={t}
                      selected={!f.invitation_template && f.template_id === t.id}
                      onSelect={() => pickSiteTemplate(t)}
                      onPreview={() => window.open(`/${wedding.slug}?template=${t.id}&intro=0`, '_blank')}
                    />
                  ))}
                </div>
                {isLovus(f.invitation_template) && <p className="mt-3 text-xs text-foreground/60">Les 3 modèles Lovus partagent les mêmes textes, photos et réglages : vous pouvez passer de l'un à l'autre sans rien perdre.</p>}
                {isLovus(f.invitation_template) && (
                  <div className="mt-5 border border-gold-dark/50 p-4 bg-background">
                    <LovusEditorPanel embedded onSaved={() => setPreviewKey((k) => k + 1)} />
                  </div>
                )}
                <p className="text-xs text-foreground/50 mt-3">Designs haut de gamme inspirés des plus belles invitations de mariage : photo plein écran, typographie soignée, animations cinématographiques.</p>
              </Section>

              <Section title="Palette personnalisée">
                <div className="flex gap-3 flex-wrap mb-4">
                  {PALETTES_BY_TEMPLATE.default.map(p => (
                    <button key={p.name} onClick={() => setF({ ...f, primary_color: p.primary, secondary_color: p.secondary })}
                      className={`p-3 border-2 ${f.primary_color === p.primary ? "border-gold-dark" : "border-transparent"}`} style={{ backgroundColor: p.secondary }}>
                      <div className="flex gap-1 mb-1"><span className="w-5 h-5" style={{ backgroundColor: p.primary }} /><span className="w-5 h-5" style={{ backgroundColor: p.accent }} /></div>
                      <div className="text-xs" style={{ color: p.primary }}>{p.name}</div>
                    </button>
                  ))}
                  <div className="block text-xs">
                    <span className="mb-1 block">Couleur principale</span>
                    <HexColorInput label="Couleur principale" value={f.primary_color || "#000000"} onChange={hex => setF({ ...f, primary_color: hex })} />
                  </div>
                  <div className="block text-xs">
                    <span className="mb-1 block">Couleur fond</span>
                    <HexColorInput label="Couleur fond" value={f.secondary_color || "#ffffff"} onChange={hex => setF({ ...f, secondary_color: hex })} />
                  </div>
                </div>
                <div className="border-t border-border pt-4">
                  <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Palette de couleurs du mariage (s'affiche sur la page)</div>
                  <p className="text-xs text-foreground/50 mb-3">Choisissez des pastilles de couleur <strong>ou</strong> importez une photo d'inspiration : elle remplacera les pastilles sur la page publique.</p>
                  {isLovus(f.invitation_template) && ((wedding as any).invitation_content?.hidden || []).includes("palette") && (
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs">
                      <span>La section « Notre palette » est masquée dans votre modèle : vos invités ne la voient pas.</span>
                      <button type="button" className="px-3 py-1 bg-foreground text-background uppercase tracking-widest text-[10px]" onClick={async () => {
                        const ic = (wedding as any).invitation_content || {};
                        const { error } = await supabase.from("weddings").update({ invitation_content: { ...ic, hidden: (ic.hidden || []).filter((h: string) => h !== "palette") } } as any).eq("id", wedding.id);
                        if (error) toast.error("Impossible d'enregistrer"); else { refresh(); setPreviewKey((k) => k + 1); toast.success("Palette affichée sur le site"); }
                      }}>Afficher sur le site</button>
                    </div>
                  )}

                  {f.palette_image_url ? (
                    <div className="mb-4">
                      <div className="relative inline-block">
                        <img src={f.palette_image_url} alt="Palette" className="w-40 h-40 object-cover border border-border" />
                        <button
                          onClick={() => setF({ ...f, palette_image_url: null })}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-white rounded-full text-xs"
                          title="Retirer la photo"
                        >×</button>
                      </div>
                      <p className="text-[10px] text-foreground/50 mt-2">Cette photo remplace les pastilles de couleur sur la page publique.</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 items-start">
                      {(f.palette_colors || []).map((c: string, i: number) => (
                        <div key={i} className="relative group flex flex-col items-center gap-1">
                          <HexColorInput compact label={`Pastille ${i + 1}`} value={c} onChange={hex => { const arr = [...f.palette_colors]; arr[i] = hex; setF({ ...f, palette_colors: arr }); }} />
                          <span className="text-[10px] text-foreground/60 max-w-[92px] text-center leading-tight">{nameFromHex(c)}</span>
                          <button aria-label={`Retirer la pastille ${i + 1}`} onClick={() => setF({ ...f, palette_colors: f.palette_colors.filter((_: any, j: number) => j !== i) })} className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground rounded-full text-[10px] opacity-0 group-hover:opacity-100 focus:opacity-100">×</button>
                        </div>
                      ))}
                      {(f.palette_colors || []).length < 6 && (
                        <button onClick={() => setF({ ...f, palette_colors: [...(f.palette_colors || []), "#C9A96E"] })} className="w-12 h-12 rounded-full border-2 border-dashed border-border flex items-center justify-center text-foreground/40 hover:border-gold-dark hover:text-gold-dark"><Plus className="w-4 h-4" /></button>
                      )}
                    </div>
                  )}

                  <label className="mt-4 inline-flex items-center gap-2 px-3 py-2 border border-dashed border-border hover:border-gold-dark cursor-pointer text-xs text-foreground/70">
                    <Upload className="w-3.5 h-3.5" />
                    {f.palette_image_url ? "Remplacer la photo d'inspiration" : "Importer une photo d'inspiration (remplace les pastilles)"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const path = `${wedding.id}/palette-${Date.now()}-${file.name}`;
                          const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
                          if (error) throw error;
                          const url = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
                          setF({ ...f, palette_image_url: url });
                          toast.success("Photo d'inspiration importée");
                        } catch (err: any) {
                          toast.error(err?.message || "Import impossible");
                        } finally {
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              </Section>





              <Section title="Polices (mises à jour en direct dans l'aperçu)">
                <div className="grid grid-cols-3 gap-3">
                  {FONT_PAIRS.map(fp => (
                    <button key={fp.id} onClick={() => setF({ ...f, font_pair: fp.id })} className={`p-4 border-2 text-center ${f.font_pair === fp.id ? "border-gold-dark" : "border-border"}`}>
                      <div style={{ fontFamily: `'${fp.heading}', serif` }} className="text-3xl">Aa</div>
                      <div className="text-xs mt-1">{fp.name}</div>
                    </button>
                  ))}
                </div>
              </Section>

              <Section title="Photo de fond du hero">
                {f.hero_image_url ? (
                  <div className="relative">
                    <img src={f.hero_image_url} alt="Hero" className="w-full h-48 object-cover" />
                    <button onClick={() => setF({ ...f, hero_image_url: null })} className="absolute top-2 right-2 bg-soft-black/80 text-ivory p-2"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button onClick={() => fileRef.current?.click()} className="w-full h-48 border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-sm text-foreground/60 hover:border-gold-dark">
                    <ImageIcon className="w-8 h-8" /> Cliquer pour télécharger une photo
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && uploadHero(e.target.files[0])} />
                <p className="text-xs text-foreground/50 mt-2">Cette photo apparaît derrière le titre du couple selon le template choisi.</p>
              </Section>

              <Section title="Enveloppe d'accueil (intro avant le site public)">
                <label className="flex items-start gap-3 cursor-pointer mb-3">
                  <input type="checkbox" className="mt-1" checked={!!f.envelope_intro_enabled} onChange={e => setF({ ...f, envelope_intro_enabled: e.target.checked })} />
                  <div>
                    <div className="text-sm font-medium">Activer l'enveloppe d'intro</div>
                    <div className="text-xs text-foreground/60">Les invités voient d'abord une enveloppe à ouvrir, puis votre site.</div>
                  </div>
                </label>
                <div className="flex gap-2 flex-wrap">
                  <Button type="button" variant="outline" onClick={() => { setEditingEnvelope(v => !v); setPreviewMode("envelope"); }}><Mail className="w-3 h-3" /> Personnaliser l'enveloppe</Button>
                  {f.envelope_intro_enabled && wedding.slug && (
                    <button onClick={() => setPreviewMode(previewMode === "envelope" ? "site" : "envelope")} className="px-4 py-2 bg-soft-black text-ivory text-xs uppercase tracking-widest">
                      {previewMode === "envelope" ? "Voir le site" : "Voir l'enveloppe"}
                    </button>
                  )}
                  <button onClick={nativeShare} className="px-4 py-2 bg-gold-dark text-ivory text-xs uppercase tracking-widest flex items-center gap-2">
                    <Share2 className="w-3 h-3" /> Partager
                  </button>
                </div>
                {editingEnvelope && <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <label className="block text-sm">Message sur l'enveloppe
                    <textarea aria-label="Message sur l'enveloppe" rows={4} value={f.envelope_message ?? ""} onChange={e => setF({ ...f, envelope_message: e.target.value })} className="mt-2 w-full bg-card border border-border py-2 px-3" />
                  </label>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="block text-sm">Initiales sur le rabat
                      <input aria-label="Initiales sur le rabat" maxLength={14} value={f.envelope_monogram ?? ""} onChange={e => setF({ ...f, envelope_monogram: e.target.value })}
                        placeholder={envelopeInitials(f.partner1_name, f.partner2_name)} className="mt-2 w-full bg-card border border-border py-2 px-3" />
                    </label>
                    <label className="block text-sm">Noms sur l'enveloppe
                      <input aria-label="Noms sur l'enveloppe" maxLength={60} value={f.envelope_names ?? ""} onChange={e => setF({ ...f, envelope_names: e.target.value })}
                        placeholder={envelopeNames(f.partner1_name, f.partner2_name)} className="mt-2 w-full bg-card border border-border py-2 px-3" />
                    </label>
                  </div>
                  <p className="text-xs text-foreground/60">Écrivez-les exactement comme vous voulez les voir, espaces compris (par exemple « E & H » ou « Emmanuella & Hass »). Les noms écrits avec un « & » s'affichent aussi en grand sur tout votre site. Laissez vide pour l'écriture automatique.</p>

                  <div className="text-sm">Carte qui sort de l'enveloppe
                    <p className="text-xs text-foreground/60 mt-1 mb-2">Mettez une photo ou une carte déjà dessinée : elle prend toute seule le format de la carte. Sans photo, la carte « Save the Date » avec vos noms s'affiche.</p>
                    <div className="flex items-start gap-3 flex-wrap">
                      <div className="relative w-56 border border-border bg-secondary overflow-hidden" style={{ aspectRatio: String(ENVELOPE_CARD_RATIO) }}>
                        {f.envelope_card_image_url
                          ? <FitPhoto src={f.envelope_card_image_url} mode="auto" blur={24} />
                          : <div className="absolute inset-0 flex items-center justify-center text-xs text-foreground/50 text-center px-3">Carte « Save the Date »</div>}
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={cardUploading} onClick={() => cardFileRef.current?.click()}>
                          <Upload className="w-3 h-3" /> {cardUploading ? "Envoi…" : f.envelope_card_image_url ? "Changer la photo" : "Ajouter une photo"}
                        </Button>
                        {f.envelope_card_image_url && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setF({ ...f, envelope_card_image_url: null })}><Trash2 className="w-3 h-3" /> Retirer</Button>
                        )}
                      </div>
                      <input ref={cardFileRef} type="file" accept="image/*" hidden onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) uploadEnvelopeCard(file); }} />
                    </div>
                  </div>

                  <div className="text-sm">Apparition du site après l'ouverture
                    <div className="mt-2 grid sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Apparition du site">
                      {ENVELOPE_REVEALS.map(r => {
                        const active = envelopeReveal(f.envelope_reveal) === r.id;
                        return (
                          <button key={r.id} type="button" role="radio" aria-checked={active} onClick={() => setF({ ...f, envelope_reveal: r.id })}
                            className={`text-left border p-3 transition-colors ${active ? "border-gold-dark bg-secondary" : "border-border hover:border-gold-dark"}`}>
                            <div className="text-sm font-medium">{r.label}</div>
                            <div className="text-xs text-foreground/60 mt-1">{r.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-xs text-foreground/60">Le sceau de l'enveloppe est un grand sceau de cire doré aux alliances, identique pour toutes les enveloppes.</p>
                  <Button type="button" onClick={saveEnvelope}><Save className="w-4 h-4" /> Enregistrer l'enveloppe</Button>
                </div>}
              </Section>
            </div>
          )}

          {tab === "images" && (
            <Section title="Images de chaque section (visibles sur la page publique)">
              <p className="text-xs text-foreground/60 mb-4">Ajoutez une image par section pour donner vie à votre page. Pour chaque image, vous pouvez choisir une <strong>forme</strong> (carré, rond, cœur…) et une <strong>animation</strong> personnalisées (sinon la forme globale s'applique).</p>
              {(() => {
                const styles = (f.section_images || {}) as Record<string, { shape?: string|null; animation?: string|null }>;
                const setStyle = (slot: string, patch: { shape?: string|null; animation?: string|null }) => {
                  const next = { ...styles, [slot]: { ...(styles[slot] || {}), ...patch } };
                  setF({ ...f, section_images: next });
                };
                const slots: { label: string; slot: string; field: string; hint: string }[] = [
                  { label: "Photo principale (Hero)",   slot: "hero",      field: "hero_image_url",      hint: "Grande image au-dessus du nom des mariés." },
                  { label: "Notre histoire",            slot: "story",     field: "story_image_url",     hint: "Photo du couple à côté du texte « Notre histoire »." },
                  { label: "Cérémonie (mairie/église)", slot: "ceremony",  field: "ceremony_image_url",  hint: "Photo du lieu de cérémonie." },
                  { label: "Réception (salle/domaine)", slot: "reception", field: "reception_image_url", hint: "Photo de la salle de réception." },
                  { label: "Image de fin / clôture",    slot: "closing",   field: "closing_image_url",   hint: "Bannière en bas de page, juste avant le footer." },
                ];
                return (
                  <div className="grid sm:grid-cols-2 gap-5">
                    {slots.map(s => (
                      <ImageUploadField
                        key={s.slot}
                        label={s.label}
                        slot={s.slot}
                        weddingId={wedding.id}
                        value={f[s.field]}
                        onChange={v => setF({ ...f, [s.field]: v })}
                        hint={s.hint}
                        shape={styles[s.slot]?.shape || null}
                        onShapeChange={shape => setStyle(s.slot, { shape })}
                        animation={styles[s.slot]?.animation || null}
                        onAnimationChange={animation => setStyle(s.slot, { animation })}
                      />
                    ))}
                  </div>
                );
              })()}
            </Section>
          )}

          {tab === "ambiance" && (
            <div className="space-y-5">
              <Section title="🎵 Musique de fond (audio ou vidéo, max 50 Mo)">
                <p className="text-xs text-foreground/60 mb-3">
                  Importez un fichier audio (MP3, M4A, WAV, AAC, OGG…) ou vidéo (MP4, MOV, WebM… — la piste audio sera lue), jusqu'à 60 s et 50 Mo. Vous pouvez aussi enregistrer un message vocal de 15 s directement depuis votre micro. La lecture est automatique et en boucle à l'ouverture de la page ; les invités peuvent couper le son.
                </p>

                <label className="flex items-center gap-2 text-sm mb-3">
                  <input type="checkbox" checked={!!f.music_enabled} onChange={e => setF({ ...f, music_enabled: e.target.checked })} />
                  Activer la musique sur le site public
                </label>

                {f.music_url ? (
                  <div className="flex items-center gap-3 p-3 border border-border bg-card">
                    <audio src={f.music_url} controls className="flex-1" />
                    <button onClick={() => setF({ ...f, music_url: null })} className="text-foreground/40 hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="h-28 border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-sm text-foreground/60 hover:border-gold-dark cursor-pointer text-center px-3">
                      <Upload className="w-5 h-5" />
                      <span>Importer un fichier</span>
                      <span className="text-[10px] opacity-70">audio ou vidéo</span>
                      <input type="file" accept="audio/*,video/*" hidden onChange={async e => {
                        const file = e.target.files?.[0]; if (!file) return;
                        const isAudio = file.type.startsWith("audio/") || /\.(mp3|m4a|wav|aac|ogg|oga|flac|webm)$/i.test(file.name);
                        const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|3gp|mkv)$/i.test(file.name);
                        if (!isAudio && !isVideo) { toast.error("Format non supporté (audio ou vidéo)"); return; }
                        if (file.size > 50 * 1024 * 1024) { toast.error("Fichier trop lourd (max 50 Mo)"); return; }
                        const url = URL.createObjectURL(file);
                        const ok = await new Promise<boolean>(resolve => {
                          const el: HTMLMediaElement = isVideo ? document.createElement("video") : document.createElement("audio");
                          el.preload = "metadata"; el.src = url;
                          el.onloadedmetadata = () => resolve(!el.duration || el.duration <= 61);
                          el.onerror = () => resolve(true); // don't block on metadata failures (iOS)
                        });
                        URL.revokeObjectURL(url);
                        if (!ok) { toast.error("Durée trop longue : 60 secondes maximum"); return; }
                        // Videos (iPhone .mov…) and uncommon formats don't play in every browser: keep only the sound, as WAV.
                        const playable = !isVideo && /\.(mp3|m4a|aac|wav)$/i.test(file.name);
                        if (playable) { await uploadMusicBlob(file, file.name, file.type || "audio/mpeg"); return; }
                        toast.info("Extraction du son…");
                        const wav = await (await import("@/lib/extractAudio")).extractAudioToWav(file);
                        if (!wav) { toast.error("Impossible de lire le son de ce fichier. Essayez un MP3 ou M4A."); return; }
                        await uploadMusicBlob(wav, file.name.replace(/\.[^.]+$/, "") .replace(/[^a-z0-9_-]/gi, "_") + ".wav", "audio/wav");
                      }} />
                    </label>
                    <button
                      type="button"
                      onClick={recording ? stopRecording : startRecording}
                      className={`h-28 border-2 border-dashed flex flex-col items-center justify-center gap-1 text-sm text-center px-3 transition ${recording ? "border-destructive bg-destructive/5 text-destructive" : "border-border text-foreground/60 hover:border-gold-dark"}`}
                    >
                      {recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      <span>{recording ? `Arrêter (${recSeconds}s / 15s)` : "Enregistrer un vocal"}</span>
                      <span className="text-[10px] opacity-70">{recording ? "Cliquez pour terminer" : "15 secondes max"}</span>
                    </button>
                  </div>
                )}


                <div className="grid grid-cols-2 gap-3 mt-3">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.music_autoplay !== false} onChange={e => setF({ ...f, music_autoplay: e.target.checked })} /> Lecture auto à l'ouverture</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.music_loop !== false} onChange={e => setF({ ...f, music_loop: e.target.checked })} /> Lecture en boucle</label>
                </div>
                <Field label="Titre affiché (optionnel)"><input value={f.music_title || ""} onChange={e => setF({ ...f, music_title: e.target.value })} className="input" placeholder="Notre chanson" /></Field>
              </Section>

              <Section title="✨ Animations sur la page publique">
                <p className="text-xs text-foreground/60 mb-3">Effets décoratifs qui flottent par-dessus la page. À utiliser avec modération pour rester élégant.</p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <label className={`p-4 border-2 cursor-pointer text-center ${f.effects_hearts ? "border-gold-dark bg-gold-dark/5" : "border-border"}`}>
                    <input type="checkbox" hidden checked={!!f.effects_hearts} onChange={e => setF({ ...f, effects_hearts: e.target.checked })} />
                    <div className="text-3xl mb-1">♥</div>
                    <div className="text-sm font-medium">Cœurs flottants</div>
                    <div className="text-xs text-foreground/60">Petits cœurs qui s'envolent doucement.</div>
                  </label>
                  <label className={`p-4 border-2 cursor-pointer text-center ${f.effects_petals ? "border-gold-dark bg-gold-dark/5" : "border-border"}`}>
                    <input type="checkbox" hidden checked={!!f.effects_petals} onChange={e => setF({ ...f, effects_petals: e.target.checked })} />
                    <div className="text-3xl mb-1">🌸</div>
                    <div className="text-sm font-medium">Pétales qui tombent</div>
                    <div className="text-xs text-foreground/60">Une pluie de pétales tout en finesse.</div>
                  </label>
                  <label className={`p-4 border-2 cursor-pointer text-center ${f.effects_confetti ? "border-gold-dark bg-gold-dark/5" : "border-border"}`}>
                    <input type="checkbox" hidden checked={!!f.effects_confetti} onChange={e => setF({ ...f, effects_confetti: e.target.checked })} />
                    <div className="text-3xl mb-1">🎊</div>
                    <div className="text-sm font-medium">Confettis</div>
                    <div className="text-xs text-foreground/60">Effet festif et léger.</div>
                  </label>
                </div>
              </Section>

              <Section title="📸 Carrousel de photos défilantes (bas de page)">
                <label className="flex items-center gap-2 text-sm mb-3">
                  <input type="checkbox" checked={!!f.floating_photos_enabled} onChange={e => setF({ ...f, floating_photos_enabled: e.target.checked })} />
                  Afficher un bandeau de photos qui défile en bas du site
                </label>
                <p className="text-xs text-foreground/60 mb-3">
                  Sans photos importées ici, les photos approuvées de la galerie seront utilisées automatiquement. Vous pouvez aussi importer une sélection dédiée :
                </p>
                <div className="flex flex-wrap gap-3 items-start">
                  {(f.floating_photos || []).map((url: string, i: number) => (
                    <div key={i} className="relative w-24 h-24 group">
                      <img src={url} alt="" className="w-full h-full object-cover rounded" />
                      <button onClick={() => setF({ ...f, floating_photos: f.floating_photos.filter((_: any, j: number) => j !== i) })} className="absolute top-1 right-1 bg-soft-black/80 text-ivory p-1 opacity-0 group-hover:opacity-100"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  ))}
                  <label className="w-24 h-24 border-2 border-dashed border-border flex flex-col items-center justify-center text-xs text-foreground/60 hover:border-gold-dark cursor-pointer gap-1">
                    <Plus className="w-4 h-4" />
                    Ajouter
                    <input type="file" accept="image/*" hidden multiple onChange={async e => {
                      const files = Array.from(e.target.files || []);
                      const urls: string[] = [];
                      for (const file of files) {
                        const path = `${wedding.id}/strip-${Date.now()}-${file.name}`;
                        const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
                        if (error) { toast.error(error.message); continue; }
                        urls.push(supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl);
                      }
                      if (urls.length) { setF({ ...f, floating_photos: [...(f.floating_photos || []), ...urls], floating_photos_enabled: true }); toast.success(`${urls.length} photo(s) ajoutée(s)`); }
                    }} />
                  </label>
                </div>
              </Section>
            </div>
          )}



          {tab === "content" && (
            <Section title="Contenu principal">
              <Field label="Message d'accueil (court)"><input value={f.welcome_message || ""} onChange={e => setF({ ...f, welcome_message: e.target.value })} className="input" /></Field>
              <Field label="Notre histoire"><RichTextEditor value={f.story_text || ""} onChange={v => setF({ ...f, story_text: v })} placeholder="Racontez votre histoire… Sélectionnez un mot pour changer sa police, le mettre en gras ou en couleur." /></Field>
              {f.invitation_template && INVITATION_TEMPLATES.some(t => t.id === f.invitation_template) ? <Button asChild variant="outline"><a href="/dashboard/cadeaux">Cadeaux & dons</a></Button> : <><Field label="Don / cagnotte — texte"><input value={f.donation_text || ""} onChange={e => setF({ ...f, donation_text: e.target.value })} className="input" /></Field>
              <Field label="Don — label bouton"><input value={f.donation_button_label || ""} onChange={e => setF({ ...f, donation_button_label: e.target.value })} className="input" /></Field>
              <Field label="Don — URL externe"><input value={f.donation_url || ""} onChange={e => setF({ ...f, donation_url: e.target.value })} className="input" placeholder="https://…" /></Field>
              </>}
            </Section>
          )}

          {tab === "program" && (
            <>
              <Section title="Style d'affichage du programme (5 designs)">
                <p className="text-xs text-foreground/60 mb-3">Choisissez la mise en page de la section "Programme" pour les invités. L'aperçu se met à jour à droite.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { id: "timeline", label: "Timeline classique", desc: "Ligne verticale avec horaires", icon: "│ ●" },
                    { id: "roadmap",  label: "Carte routière 🗺️",   desc: "Route en zigzag, esprit road-trip", icon: "↯" },
                    { id: "cards",    label: "Cartes illustrées",   desc: "Une grande carte par moment", icon: "▭ ▭" },
                    { id: "stamps",   label: "Cachets postaux ✉️",  desc: "Style timbres vintage en grille", icon: "✉" },
                    { id: "elegant",  label: "Élégant alterné",     desc: "Photos en alternance gauche/droite", icon: "◐ ◑" },
                  ].map(opt => (
                    <button key={opt.id} onClick={() => setF({ ...f, program_style: opt.id })}
                      className={`p-4 border-2 text-left ${ (f.program_style || 'timeline') === opt.id ? "border-gold-dark" : "border-border"} bg-card hover:border-gold-dark/60 transition-colors`}>
                      <div className="text-2xl mb-1 text-gold-dark">{opt.icon}</div>
                      <div className="text-sm font-medium">{opt.label}</div>
                      <div className="text-xs text-foreground/60 mt-1">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </Section>

              <Section title="Programme & Lieux de la journée">
              <p className="text-xs text-foreground/60 mb-3">Ajoutez chaque moment (mairie, cérémonie, vin d'honneur, dîner…) avec son adresse et sa photo. Un bouton « Y aller » sera affiché aux invités pour ouvrir Google Maps.</p>
              <div className="space-y-4">
                {(f.program_items || []).map((p: any, i: number) => (
                  <div key={i} className="p-4 border border-border bg-card space-y-2">
                    <div className="grid grid-cols-12 gap-2">
                      <input value={p.time || ""} onChange={e => updateArr(f, setF, "program_items", i, { ...p, time: e.target.value })} placeholder="14h00" className="col-span-2 input" />
                      <input value={p.title || ""} onChange={e => updateArr(f, setF, "program_items", i, { ...p, title: e.target.value })} placeholder="Cérémonie civile" className="col-span-4 input" />
                      <input value={p.location || ""} onChange={e => updateArr(f, setF, "program_items", i, { ...p, location: e.target.value })} placeholder="Mairie / Église / Domaine" className="col-span-5 input" />
                      <button onClick={() => removeArr(f, setF, "program_items", i)} className="col-span-1 text-foreground/40 hover:text-destructive flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <input value={p.address || ""} onChange={e => updateArr(f, setF, "program_items", i, { ...p, address: e.target.value })} placeholder="Adresse complète (pour Google Maps)" className="input" />
                    <input value={p.description || ""} onChange={e => updateArr(f, setF, "program_items", i, { ...p, description: e.target.value })} placeholder="Description (optionnel)" className="input" />
                    <div className="flex items-start gap-3 pt-2">
                      {p.image_url ? (
                        <div className="relative w-32 h-24 shrink-0">
                          <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                          <button onClick={() => updateArr(f, setF, "program_items", i, { ...p, image_url: null })} className="absolute top-1 right-1 bg-soft-black/80 text-ivory p-1"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <label className="w-32 h-24 shrink-0 border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-xs text-foreground/60 hover:border-gold-dark cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>Photo du lieu</span>
                          <input type="file" accept="image/*" hidden onChange={async e => {
                            const file = e.target.files?.[0]; if (!file) return;
                            const path = `${wedding.id}/program-${Date.now()}-${file.name}`;
                            const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
                            if (error) { toast.error(error.message); return; }
                            const url = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
                            updateArr(f, setF, "program_items", i, { ...p, image_url: url });
                            toast.success("Photo ajoutée");
                          }} />
                        </label>
                      )}
                      <div className="text-xs text-foreground/50 leading-relaxed">
                        La photo s'affichera en haut de cette étape sur la page publique. L'adresse sera utilisée pour le bouton « Y aller » (ouvre Google Maps).
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setF({ ...f, program_items: [...(f.program_items || []), { time: "", title: "", location: "", address: "", description: "", image_url: null }] })} className="mt-3 px-4 py-2 border border-border text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter un moment</button>
              </Section>
            </>
          )}


          {tab === "stay" && (
            <Section title="Hébergements (Airbnb, hôtels…)">
              <p className="text-xs text-foreground/60 mb-3">Aide tes invités à trouver un toit. Les liens Airbnb / Booking ouvrent en nouvel onglet.</p>
              <div className="space-y-3">
                {(f.accommodations || []).map((a: any, i: number) => (
                  <div key={i} className="p-3 border border-border bg-card space-y-2">
                    <div className="grid grid-cols-12 gap-2">
                      <input value={a.name || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, name: e.target.value })} placeholder="Nom" className="col-span-5 input" />
                      <select value={a.platform || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, platform: e.target.value })} className="col-span-3 input">
                        <option value="">Plateforme</option><option>Airbnb</option><option>Booking</option><option>Hôtel</option><option>Gîte</option><option>Autre</option>
                      </select>
                      <input value={a.distance || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, distance: e.target.value })} placeholder="2 km" className="col-span-2 input" />
                      <input value={a.price || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, price: e.target.value })} placeholder="120€/nuit" className="col-span-2 input" />
                    </div>
                    <input value={a.url || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, url: e.target.value })} placeholder="https://airbnb.com/… ou https://booking.com/…" className="input" />
                    <input value={a.description || ""} onChange={e => updateArr(f, setF, "accommodations", i, { ...a, description: e.target.value })} placeholder="Description courte (optionnel)" className="input" />
                    <button onClick={() => removeArr(f, setF, "accommodations", i)} className="text-xs text-destructive flex items-center gap-1"><Trash2 className="w-3 h-3" /> Supprimer</button>
                  </div>
                ))}
              </div>
              <button onClick={() => setF({ ...f, accommodations: [...(f.accommodations || []), { name: "", platform: "", url: "", distance: "", price: "", description: "" }] })} className="mt-3 px-4 py-2 border border-border text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter un hébergement</button>
            </Section>
          )}

          {tab === "info" && (
            <Section title="Infos pratiques (s'affichent en encart sur la page)">
              <Field label="Dress code"><input value={f.dress_code || ""} onChange={e => setF({ ...f, dress_code: e.target.value })} className="input" placeholder="Tenue de cocktail élégante" /></Field>
              <Field label="Palette de couleurs"><input value={f.color_palette_text || ""} onChange={e => setF({ ...f, color_palette_text: e.target.value })} className="input" placeholder="Tons sauge, ivoire, doré" /></Field>
              <Field label="Consignes / À savoir"><textarea value={f.welcome_notes || ""} onChange={e => setF({ ...f, welcome_notes: e.target.value })} rows={3} className="input" placeholder="Parking gratuit · Voiturier · Enfants bienvenus…" /></Field>
            </Section>
          )}

          {tab === "rsvp" && (
            <Section title="Questions personnalisées du RSVP">
              <p className="text-xs text-foreground/60 mb-3">S'ajoutent au formulaire RSVP public (en plus du nom/email/présence/menu).</p>
              <div className="space-y-3">
                {(f.rsvp_questions || []).map((q: any, i: number) => (
                  <div key={i} className="p-3 border border-border bg-card grid grid-cols-12 gap-2">
                    <input value={q.label || ""} onChange={e => updateArr(f, setF, "rsvp_questions", i, { ...q, label: e.target.value })} placeholder="Votre question (ex: Venez-vous accompagné·e ?)" className="col-span-7 input" />
                    <select value={q.type || "text"} onChange={e => updateArr(f, setF, "rsvp_questions", i, { ...q, type: e.target.value })} className="col-span-3 input">
                      <option value="text">Réponse libre</option><option value="yesno">Oui / Non</option><option value="choice">Choix multiples</option>
                    </select>
                    <label className="col-span-1 flex items-center text-xs gap-1"><input type="checkbox" checked={!!q.required} onChange={e => updateArr(f, setF, "rsvp_questions", i, { ...q, required: e.target.checked })} /> Obl.</label>
                    <button onClick={() => removeArr(f, setF, "rsvp_questions", i)} className="col-span-1 text-foreground/40 hover:text-destructive flex justify-center"><Trash2 className="w-4 h-4" /></button>
                    {q.type === "choice" && <input value={q.options || ""} onChange={e => updateArr(f, setF, "rsvp_questions", i, { ...q, options: e.target.value })} placeholder="Option 1, Option 2, Option 3" className="col-span-12 input" />}
                  </div>
                ))}
              </div>
              <button onClick={() => setF({ ...f, rsvp_questions: [...(f.rsvp_questions || []), { label: "", type: "text", required: false }] })} className="mt-3 px-4 py-2 border border-border text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Ajouter une question</button>
            </Section>
          )}

          {tab === "options" && (
            <div className="space-y-5">
              <Section title="Sections actives">
                <div className="grid grid-cols-2 gap-2">
                  {SECTIONS.map(s => {
                    const active = f.sections_enabled?.[s.key] !== false;
                    return <label key={s.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={() => toggleSection(s.key)} /> {s.label}</label>;
                  })}
                </div>
              </Section>
              <Section title="Forme des photos sur le site (s'applique partout)">
                <p className="text-xs text-foreground/60 mb-3">Choisissez la forme appliquée à toutes les photos du site public : photo principale des mariés, galerie, "Notre histoire"…</p>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { id: "square",  label: "Carré",  preview: "rounded-none" },
                    { id: "rounded", label: "Arrondi", preview: "rounded-xl" },
                    { id: "circle",  label: "Rond",   preview: "rounded-full" },
                    { id: "heart",   label: "Cœur ♥",  preview: "" },
                  ].map(opt => (
                    <button key={opt.id} onClick={() => setF({ ...f, photo_shape: opt.id })}
                      className={`p-3 border-2 ${f.photo_shape === opt.id ? "border-gold-dark" : "border-border"} bg-card flex flex-col items-center gap-2`}>
                      {opt.id === "heart" ? (
                        <div className="w-12 h-12 bg-gradient-gold" style={{ clipPath: "path('M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z')", maskImage: "path('M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z')", WebkitMaskImage: "path('M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z')" }}>
                          <svg viewBox="0 0 24 24" className="w-12 h-12 fill-gold-dark"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" /></svg>
                        </div>
                      ) : (
                        <div className={`w-12 h-12 bg-gradient-gold ${opt.preview}`} />
                      )}
                      <span className="text-xs">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </Section>
              <div className="text-xs text-foreground/50">Le style du programme se règle dans l'onglet « Programme & Lieux ».</div>
              <Section title="Mot de passe (optionnel)">
                <input value={f.page_password || ""} onChange={e => setF({ ...f, page_password: e.target.value })} placeholder="Laisser vide pour public" className="input" />
              </Section>
              <div className="text-xs text-foreground/50 -mt-2">Le réglage « Enveloppe d'accueil » est dans l'onglet Design.</div>
            </div>
          )}

          {tab === "african" && f.is_traditional_african && (
            <div className="space-y-5">
              <Section title="Rideau d'ouverture (pagne)">
                <label className="flex items-center gap-2 text-sm mb-3">
                  <input type="checkbox" checked={!!f.curtain_enabled} onChange={e => setF({ ...f, curtain_enabled: e.target.checked })} />
                  Activer le rideau d'ouverture (motif traditionnel)
                </label>
                {f.curtain_enabled && (
                  <div className="flex gap-2 flex-wrap">
                    {["wax", "kente", "silk"].map(s => (
                      <button key={s} onClick={() => setF({ ...f, curtain_style: s })}
                        className={`px-4 py-2 border text-xs uppercase tracking-widest ${f.curtain_style === s ? "border-gold-dark bg-gold-dark/10" : "border-border"}`}>
                        {s === "wax" ? "Pagne wax" : s === "kente" ? "Kente" : "Soie"}
                      </button>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="Couleur du thème (par nom)">
                <p className="text-xs text-foreground/60 mb-3">Tapez un nom de couleur en français (ex: "orange brûlé", "bleu majorelle", "vert émeraude").</p>
                <div className="flex gap-2">
                  <input
                    value={f.theme_color_query || ""}
                    onChange={e => setF({ ...f, theme_color_query: e.target.value })}
                    className="input" placeholder="orange brûlé"
                  />
                  <button
                    onClick={() => {
                      const hit = hexFromName(f.theme_color_query || "");
                      if (!hit) { toast.error("Couleur non reconnue"); return; }
                      setF({ ...f, primary_color: hit.hex, theme_color_query: hit.name });
                      toast.success(`Couleur appliquée : ${hit.name}`);
                    }}
                    className="px-3 py-2 border border-gold-dark text-gold-dark text-xs uppercase tracking-widest flex items-center gap-1"
                  ><Search className="w-3 h-3" /> Trouver</button>
                </div>
              </Section>

              <Section title="La Dot / cérémonie coutumière">
                <ProposalArea value={f.african_dot_text} onChange={v => setF({ ...f, african_dot_text: v })} proposals={DOT_PROPOSALS} rows={4} />
              </Section>

              <Section title="Nos deux familles">
                <ProposalArea value={f.african_families_text} onChange={v => setF({ ...f, african_families_text: v })} proposals={FAMILIES_PROPOSALS} rows={4} />
              </Section>

              <Section title="Code vestimentaire / pagne">
                <ProposalArea value={f.african_dresscode_text} onChange={v => setF({ ...f, african_dresscode_text: v })} proposals={DRESSCODE_PROPOSALS} rows={3} />
                <div className="flex items-center gap-3 mt-3">
                  {f.african_pagne_image_url && <img src={f.african_pagne_image_url} className="w-20 h-20 object-cover rounded" alt="" />}
                  <label className="px-3 py-2 border border-border cursor-pointer text-xs uppercase tracking-widest hover:border-gold-dark flex items-center gap-2">
                    <ShirtIcon className="w-3 h-3" /> {f.african_pagne_image_url ? "Changer" : "Photo du pagne officiel"}
                    <input type="file" accept="image/*" className="hidden" onChange={async e => {
                      const file = e.target.files?.[0]; if (!file) return;
                      const path = `${wedding.id}/african-${Date.now()}-${file.name}`;
                      const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
                      if (error) { toast.error(error.message); return; }
                      const url = supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
                      setF({ ...f, african_pagne_image_url: url });
                    }} />
                  </label>
                </div>
              </Section>

              <Section title="Programme cérémoniel détaillé">
                <ProposalArea value={f.african_program_text} onChange={v => setF({ ...f, african_program_text: v })} proposals={PROGRAM_PROPOSALS} rows={6} />
              </Section>

              <Section title="Images d'ambiance (dot, tenues, décor…)">
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {(f.african_ambiance_images || []).map((url: string, idx: number) => (
                    <div key={idx} className="relative group aspect-square">
                      <img src={url} className="w-full h-full object-cover" alt="" />
                      <button
                        onClick={() => setF({ ...f, african_ambiance_images: f.african_ambiance_images.filter((_: any, i: number) => i !== idx) })}
                        className="absolute top-1 right-1 p-1 bg-black/60 text-white opacity-0 group-hover:opacity-100">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <label className="aspect-square border-2 border-dashed border-border hover:border-gold-dark flex items-center justify-center cursor-pointer">
                    <Plus className="w-6 h-6 text-foreground/40" />
                    <input type="file" accept="image/*" multiple className="hidden" onChange={async e => {
                      const files = Array.from(e.target.files || []);
                      const urls: string[] = [];
                      for (const file of files) {
                        const path = `${wedding.id}/african-amb-${Date.now()}-${file.name}`;
                        const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
                        if (error) { toast.error(error.message); continue; }
                        urls.push(supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl);
                      }
                      if (urls.length) setF({ ...f, african_ambiance_images: [...(f.african_ambiance_images || []), ...urls] });
                    }} />
                  </label>
                </div>
              </Section>

              <p className="text-xs text-foreground/50">N'oubliez pas de cliquer sur <strong>Enregistrer</strong> en haut pour publier les changements.</p>
            </div>
          )}
        </div>


        {/* PREVIEW */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="bg-card border border-border overflow-hidden">
            <div className="p-3 bg-secondary text-xs uppercase tracking-widest text-foreground/60 flex justify-between items-center gap-2">
              <span className="truncate">Aperçu live · {INVITATION_TEMPLATES.find(t => t.id === f.invitation_template)?.name ?? TEMPLATES.find(t => t.id === f.template_id)?.name}{previewMode === "envelope" && " · Enveloppe"}</span>
              <div className="flex items-center gap-2">
                {f.envelope_intro_enabled && (
                  <button onClick={() => setPreviewMode(previewMode === "envelope" ? "site" : "envelope")} className="text-[10px] uppercase tracking-widest border border-border px-2 py-1 hover:border-gold-dark">
                    {previewMode === "envelope" ? "Site" : "Enveloppe"}
                  </button>
                )}
                <button onClick={() => setPreviewKey(k => k + 1)} title="Rafraîchir" className="text-foreground/60 hover:text-gold-dark"><RefreshCw className="w-3 h-3" /></button>
                <a href={`/${wedding.slug}`} target="_blank" rel="noreferrer" className="text-gold-dark text-[10px] uppercase tracking-widest">Ouvrir ↗</a>
              </div>
            </div>
            <iframe key={previewKey} src={`/${wedding.slug}?preview=1${previewMode === "envelope" ? "&intro=1" : "&intro=0"}`} className="w-full h-[700px] bg-white" title="Aperçu" />
            <div className="p-2 text-[11px] text-foreground/50 text-center">L'aperçu se met à jour automatiquement après chaque changement.</div>
          </div>
        </div>
      </div>

      <style>{`.input { width: 100%; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); padding: 0.5rem 0.75rem; outline: none; } .input:focus { border-color: hsl(var(--gold-dark)); }`}</style>
    </DashboardLayout>
  );
}

function updateArr(f: any, setF: any, key: string, i: number, val: any) {
  const arr = [...(f[key] || [])]; arr[i] = val; setF({ ...f, [key]: arr });
}
function removeArr(f: any, setF: any, key: string, i: number) {
  const arr = [...(f[key] || [])]; arr.splice(i, 1); setF({ ...f, [key]: arr });
}

function Section({ title, children }: any) {
  return <div className="bg-card border border-border p-5 mb-4"><h3 className="display text-lg mb-4">{title}</h3>{children}</div>;
}
function Field({ label, children }: any) {
  return <div className="mb-3"><label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">{label}</label>{children}</div>;
}

function ProposalArea({ value, onChange, proposals, rows = 3 }: { value: string; onChange: (v: string) => void; proposals: string[]; rows?: number }) {
  return (
    <div>
      <details className="text-xs mb-2">
        <summary className="cursor-pointer text-gold-dark hover:underline">Voir des propositions de texte</summary>
        <div className="mt-2 space-y-2 p-3 bg-secondary/30 border border-border">
          {proposals.map((p, i) => (
            <button key={i} type="button" onClick={() => onChange(p)}
              className="block w-full text-left text-xs p-2 bg-card border border-border hover:border-gold-dark whitespace-pre-line">
              {p}
            </button>
          ))}
        </div>
      </details>
      <textarea rows={rows} value={value || ""} onChange={e => onChange(e.target.value)}
        className="w-full bg-card border border-border py-2 px-3" />
    </div>
  );
}
