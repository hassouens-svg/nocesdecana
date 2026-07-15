import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ChevronLeft, ChevronRight, Check, Music, Mail, ImageIcon, BookOpen,
  Building2, MapPin, Palette, Sparkles, Upload, Play, Pause, Trash2, Plus, Loader2,
  Search, Wand2, Globe2, Shirt as ShirtIcon
} from "lucide-react";
import logoNDC from "@/assets/logo-noces-de-cana.png";
import { hexFromName } from "@/lib/colorNames";
import { STORY_PROPOSALS, DOT_PROPOSALS, FAMILIES_PROPOSALS, PROGRAM_PROPOSALS, DRESSCODE_PROPOSALS } from "@/lib/textProposals";

/* ---------------- Envelope style presets ---------------- */
const ENVELOPE_PRESETS = [
  { id: "ivory-gold",   name: "Ivoire & Or",      paper: "#FFFDF8", bg: "#F5F1E8", flap: "#E8DFC7", seal: "#C9A96E" },
  { id: "kraft",        name: "Kraft naturel",    paper: "#FBF6EC", bg: "#C8A87A", flap: "#B59565", seal: "#5C4732" },
  { id: "noir",         name: "Noir & Or",        paper: "#FBF6EC", bg: "#1A1A1A", flap: "#2C2C2C", seal: "#D4AF37" },
  { id: "emerald",      name: "Émeraude",         paper: "#FFFDF8", bg: "#0F5132", flap: "#0A3D24", seal: "#D4AF37" },
  { id: "bordeaux",     name: "Bordeaux",         paper: "#FBF6EC", bg: "#5C1A2B", flap: "#42121F", seal: "#D4AF37" },
  { id: "marine",       name: "Bleu Marine",      paper: "#FBF6EC", bg: "#1B2A4E", flap: "#121F3B", seal: "#D4AF37" },
  { id: "blush",        name: "Rose Poudré",      paper: "#FFF9F5", bg: "#E8C4C8", flap: "#D9A8AE", seal: "#8B3A4E" },
  { id: "sage",         name: "Vert Sauge",       paper: "#FBF8F0", bg: "#A8B5A0", flap: "#8E9C85", seal: "#3F4F38" },
];

const FONT_PRESETS = [
  { id: "italiana",   name: "Italiana (élégant)",   className: "italiana" },
  { id: "display",    name: "Display (classique)",  className: "display" },
  { id: "serif",      name: "Serif (intemporel)",   className: "font-serif" },
];

type Chapter = { id: string; title: string; date?: string; text: string; photo_url?: string };

const STEPS = [
  { id: "envelope", title: "Enveloppe d'ouverture", icon: Mail },
  { id: "colors",   title: "Couleurs du site",      icon: Palette },
  { id: "music",    title: "Musique d'ambiance",    icon: Music },
  { id: "story",    title: "Notre histoire",        icon: BookOpen },
  { id: "mairie",   title: "Mairie",                icon: Building2 },
  { id: "venues",   title: "Lieux détaillés",       icon: MapPin },
  { id: "african",  title: "Mariage traditionnel",  icon: Globe2 },
];

export default function InvitationSetup() {
  const { wedding, refresh } = useWedding();
  const [stepIdx, setStepIdx] = useState(0);
  const [mode, setMode] = useState<"wizard" | "panel">("wizard");
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<any>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [colorQuery, setColorQuery] = useState("");
  const [colorQueryResult, setColorQueryResult] = useState<string | null>(null);

  useEffect(() => {
    if (!wedding) return;
    setState({
      // envelope
      envelope_style: wedding.envelope_style || "ivory-gold",
      envelope_paper_color: wedding.envelope_paper_color || "",
      envelope_flap_color: wedding.envelope_flap_color || "",
      envelope_seal_color: wedding.envelope_seal_color || "",
      envelope_monogram: wedding.envelope_monogram || "",
      envelope_message: wedding.envelope_message || "",
      envelope_font: wedding.envelope_font || "italiana",
      // colors
      accent_color: wedding.accent_color || wedding.primary_color || "#C9A96E",
      background_color: wedding.background_color || "#FBF6EC",
      text_color: wedding.text_color || "#1A1A1A",
      // music
      music_enabled: wedding.music_enabled ?? false,
      music_url: wedding.music_url || "",
      music_title: wedding.music_title || "",
      music_artist: wedding.music_artist || "",
      music_autoplay: wedding.music_autoplay ?? true,
      music_loop: wedding.music_loop ?? true,
      // story
      story_chapters: Array.isArray(wedding.story_chapters) ? wedding.story_chapters : [],
      // mairie
      mairie_location: wedding.mairie_location || "",
      mairie_address: wedding.mairie_address || "",
      mairie_date: wedding.mairie_date || "",
      mairie_time: wedding.mairie_time || "",
      mairie_gps: wedding.mairie_gps || "",
      mairie_message: wedding.mairie_message || "",
      mairie_image_url: wedding.mairie_image_url || "",
      // venues
      ceremony_gps: wedding.ceremony_gps || "",
      ceremony_parking: wedding.ceremony_parking || "",
      ceremony_message: wedding.ceremony_message || "",
      reception_gps: wedding.reception_gps || "",
      reception_parking: wedding.reception_parking || "",
      reception_message: wedding.reception_message || "",
      // Traditional African
      is_traditional_african: wedding.is_traditional_african ?? false,
      curtain_enabled: wedding.curtain_enabled ?? false,
      curtain_style: wedding.curtain_style || "wax",
      african_dot_text: wedding.african_dot_text || "",
      african_families_text: wedding.african_families_text || "",
      african_dresscode_text: wedding.african_dresscode_text || "",
      african_pagne_image_url: wedding.african_pagne_image_url || "",
      african_program_text: wedding.african_program_text || "",
      african_ambiance_images: Array.isArray(wedding.african_ambiance_images) ? wedding.african_ambiance_images : [],
      theme_color_query: wedding.theme_color_query || "",
    });
    setMode(wedding.customization_completed ? "panel" : "wizard");
    setStepIdx(Math.min(wedding.customization_step || 0, STEPS.length - 1));
  }, [wedding?.id]);

  if (!wedding || !state) {
    return (
      <DashboardLayout title="Personnaliser l'invitation">
        <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gold-dark" /></div>
      </DashboardLayout>
    );
  }

  const PublishedBanner = (
    <div className="mb-6 p-4 border border-gold-dark/30 bg-gold-dark/5 rounded flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3 min-w-0">
        <Sparkles className="w-5 h-5 text-gold-dark shrink-0" />
        <div className="min-w-0">
          <div className="font-medium text-sm">Votre nouvelle page d'invitation premium</div>
          <div className="text-xs text-foreground/60 truncate">
            Publiée à <span className="font-mono">/invitation/{wedding.slug}</span>
          </div>
        </div>
      </div>
      <a href={`/invitation/${wedding.slug}`} target="_blank" rel="noreferrer"
        className="px-4 py-2 bg-soft-black text-ivory text-xs uppercase tracking-widest shrink-0">
        Ouvrir la page publiée
      </a>
    </div>
  );

  const set = (patch: any) => setState((s: any) => ({ ...s, ...patch }));

  const saveAll = async (extra: any = {}) => {
    setSaving(true);
    const payload = { ...state, ...extra };
    const { error } = await supabase.from("weddings").update(payload).eq("id", wedding.id);
    setSaving(false);
    if (error) { toast.error(error.message); return false; }
    await refresh();
    return true;
  };

  const next = async () => {
    const ok = await saveAll({ customization_step: stepIdx + 1 });
    if (!ok) return;
    if (stepIdx >= STEPS.length - 1) {
      await saveAll({ customization_completed: true, customization_completed_at: new Date().toISOString() });
      setMode("panel");
      toast.success("Personnalisation terminée ✨");
    } else {
      setStepIdx(stepIdx + 1);
    }
  };

  /* ---------------- Music upload ---------------- */
  const uploadMusic = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) { toast.error("Fichier trop volumineux (15 Mo max)"); return; }
    setSaving(true);
    const path = `${wedding.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const { error: upErr } = await supabase.storage.from("wedding-music").upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) { setSaving(false); toast.error(upErr.message); return; }
    const { data: signed } = await supabase.storage.from("wedding-music").createSignedUrl(path, 60 * 60 * 24 * 365);
    const url = signed?.signedUrl || "";
    set({ music_url: url, music_enabled: true, music_title: state.music_title || file.name.replace(/\.[^.]+$/, "") });
    setSaving(false);
    toast.success("Musique importée");
  };

  /* ---------------- Image upload (mairie + story chapters) ---------------- */
  const uploadImage = async (file: File, bucket: string, folder: string): Promise<string | null> => {
    const path = `${wedding.id}/${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type });
    if (error) { toast.error(error.message); return null; }
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const toggleAudio = () => {
    if (!state.music_url) return;
    if (!audioEl) {
      const a = new Audio(state.music_url);
      a.loop = state.music_loop;
      a.onended = () => setAudioPlaying(false);
      setAudioEl(a);
      a.play().then(() => setAudioPlaying(true)).catch(() => toast.error("Lecture impossible"));
    } else if (audioPlaying) {
      audioEl.pause(); setAudioPlaying(false);
    } else {
      audioEl.play(); setAudioPlaying(true);
    }
  };

  /* ---------------- Step renderers ---------------- */
  const StepEnvelope = (
    <div className="space-y-5">
      <div>
        <label className="text-xs uppercase tracking-widest text-foreground/60">Style</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
          {ENVELOPE_PRESETS.map(p => (
            <button key={p.id} onClick={() => set({
              envelope_style: p.id,
              envelope_paper_color: p.paper, envelope_flap_color: p.flap, envelope_seal_color: p.seal,
            })}
              className={`p-3 border-2 transition-all ${state.envelope_style === p.id ? "border-gold-dark scale-[1.02]" : "border-border"}`}
              style={{ backgroundColor: p.bg }}>
              <div className="aspect-[3/2] flex items-end justify-end p-1">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: p.seal }} />
              </div>
              <div className="text-[10px] mt-1 text-center" style={{ color: p.seal }}>{p.name}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <ColorField label="Papier" value={state.envelope_paper_color || "#FFFDF8"} onChange={v => set({ envelope_paper_color: v })} />
        <ColorField label="Enveloppe / rabat" value={state.envelope_flap_color || "#E8DFC7"} onChange={v => set({ envelope_flap_color: v })} />
        <ColorField label="Sceau / accent" value={state.envelope_seal_color || "#C9A96E"} onChange={v => set({ envelope_seal_color: v })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Monogramme (sceau)" placeholder={`${(wedding.partner1_name||"?")[0]}&${(wedding.partner2_name||"?")[0]}`}
          value={state.envelope_monogram} onChange={v => set({ envelope_monogram: v })} />
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60">Police</label>
          <select value={state.envelope_font} onChange={e => set({ envelope_font: e.target.value })}
            className="w-full bg-card border border-border py-2 px-3 mt-1">
            {FONT_PRESETS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs uppercase tracking-widest text-foreground/60">Message court</label>
        <textarea rows={3} value={state.envelope_message} onChange={e => set({ envelope_message: e.target.value })}
          placeholder="Un mot intime que vos invités liront en ouvrant l'enveloppe…"
          className="w-full bg-card border border-border py-2 px-3 mt-1" />
      </div>

      <div className="p-4 border border-border bg-secondary/20 space-y-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={state.curtain_enabled} onChange={e => set({ curtain_enabled: e.target.checked })} />
          <span className="text-sm font-medium">Rideau d'ouverture (s'écarte à l'arrivée)</span>
        </label>
        {state.curtain_enabled && (
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "wax", label: "Pagne wax" },
              { id: "kente", label: "Kente" },
              { id: "silk", label: "Soie unie" },
            ].map(o => (
              <button key={o.id} type="button" onClick={() => set({ curtain_style: o.id })}
                className={`p-2 text-xs border-2 ${state.curtain_style === o.id ? "border-gold-dark" : "border-border"}`}>
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const StepColors = (
    <div className="space-y-5">
      <p className="text-sm text-foreground/70">Choisissez les couleurs principales de votre page d'invitation publique. Vous pouvez glisser le sélecteur ou taper un code hex.</p>

      <div className="p-4 border border-gold-dark/30 bg-gold-dark/5 rounded space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Wand2 className="w-4 h-4 text-gold-dark" /> Trouver une couleur par son nom
        </div>
        <p className="text-xs text-foreground/60">Ex. « orange brûlé », « vert émeraude », « bleu majorelle », « safran », « rouille »…</p>
        <form
          onSubmit={e => {
            e.preventDefault();
            const found = hexFromName(colorQuery);
            if (!found) { setColorQueryResult(null); toast.error("Couleur inconnue — essayez un autre mot"); return; }
            setColorQueryResult(found.hex);
            set({ accent_color: found.hex, theme_color_query: colorQuery });
            toast.success(`${found.name} appliqué`);
          }}
          className="flex gap-2"
        >
          <input
            type="text" value={colorQuery} onChange={e => setColorQuery(e.target.value)}
            placeholder="Nom de couleur en français…"
            className="flex-1 bg-card border border-border py-2 px-3 text-sm"
          />
          <button type="submit" className="px-4 py-2 bg-soft-black text-ivory text-xs uppercase tracking-widest flex items-center gap-2">
            <Search className="w-3 h-3" /> Trouver
          </button>
          {colorQueryResult && (
            <div className="w-10 h-10 border border-border" style={{ backgroundColor: colorQueryResult }} title={colorQueryResult} />
          )}
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ColorField label="Couleur principale" value={state.accent_color} onChange={v => set({ accent_color: v })} />
        <ColorField label="Fond" value={state.background_color} onChange={v => set({ background_color: v })} />
        <ColorField label="Texte" value={state.text_color} onChange={v => set({ text_color: v })} />
      </div>
      <div className="p-6 rounded border" style={{ backgroundColor: state.background_color, color: state.text_color }}>
        <div className="text-[10px] uppercase tracking-[0.4em]" style={{ color: state.accent_color }}>Aperçu</div>
        <div className="display text-3xl mt-2">{wedding.partner1_name} & {wedding.partner2_name}</div>
        <div className="w-12 h-px my-3" style={{ backgroundColor: state.accent_color }} />
        <p className="text-sm opacity-80">Voici comment votre palette s'applique au site.</p>
      </div>
      <div>
        <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Palettes suggérées</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { a: "#C9A96E", b: "#FBF6EC", t: "#1A1A1A", name: "Ivoire & Or" },
            { a: "#D4AF37", b: "#1A1A1A", t: "#F5F1E8", name: "Noir & Or" },
            { a: "#0F5132", b: "#FBF6EC", t: "#0F5132", name: "Émeraude" },
            { a: "#8B3A4E", b: "#FFF9F5", t: "#5C1A2B", name: "Blush bordeaux" },
            { a: "#3F4F38", b: "#F5F1E8", t: "#1F3A2E", name: "Sauge" },
            { a: "#5C4732", b: "#F5E1D8", t: "#5C4732", name: "Terracotta" },
            { a: "#1B2A4E", b: "#FBF6EC", t: "#1B2A4E", name: "Marine" },
            { a: "#C97D60", b: "#FFFDF8", t: "#5C2A1A", name: "Cuivre" },
          ].map(p => (
            <button key={p.name} onClick={() => set({ accent_color: p.a, background_color: p.b, text_color: p.t })}
              className="p-2 border border-border hover:border-gold-dark text-left">
              <div className="flex gap-1 mb-1">
                <div className="w-6 h-6 rounded-full" style={{ background: p.a }} />
                <div className="w-6 h-6 rounded-full border" style={{ background: p.b }} />
                <div className="w-6 h-6 rounded-full" style={{ background: p.t }} />
              </div>
              <div className="text-[10px]">{p.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const StepMusic = (
    <div className="space-y-5">
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={state.music_enabled} onChange={e => set({ music_enabled: e.target.checked })} />
        <span className="text-sm">Activer la musique d'ambiance sur la page publique</span>
      </label>
      <div className="p-4 border border-dashed border-border bg-secondary/20">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            {state.music_url ? (
              <button onClick={toggleAudio} className="w-10 h-10 rounded-full bg-gold-dark text-soft-black flex items-center justify-center">
                {audioPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            ) : <Music className="w-8 h-8 text-foreground/40" />}
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{state.music_title || "Aucune musique"}</div>
              <div className="text-xs text-foreground/60 truncate">{state.music_artist || (state.music_url ? "Personnalisé" : "Importez un fichier MP3")}</div>
            </div>
          </div>
          <label className="px-3 py-2 border border-border cursor-pointer text-xs uppercase tracking-widest hover:border-gold-dark flex items-center gap-2">
            <Upload className="w-3 h-3" /> Importer
            <input type="file" accept="audio/*" className="hidden" onChange={e => e.target.files?.[0] && uploadMusic(e.target.files[0])} />
          </label>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Titre" value={state.music_title} onChange={v => set({ music_title: v })} />
        <Field label="Artiste" value={state.music_artist} onChange={v => set({ music_artist: v })} />
      </div>
      <div className="flex gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={state.music_autoplay} onChange={e => set({ music_autoplay: e.target.checked })} /> Lecture automatique</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={state.music_loop} onChange={e => set({ music_loop: e.target.checked })} /> En boucle</label>
      </div>
      <p className="text-xs text-foreground/60">Conseil : préférez un MP3 court (1-3 min) en boucle, &lt; 5 Mo. Les navigateurs mobiles peuvent bloquer l'auto-play.</p>
    </div>
  );

  const addChapter = () => set({
    story_chapters: [...state.story_chapters, { id: crypto.randomUUID(), title: "Nouveau chapitre", text: "" }],
  });
  const updateChapter = (id: string, patch: Partial<Chapter>) => set({
    story_chapters: state.story_chapters.map((c: Chapter) => c.id === id ? { ...c, ...patch } : c),
  });
  const removeChapter = (id: string) => set({ story_chapters: state.story_chapters.filter((c: Chapter) => c.id !== id) });

  const StepStory = (
    <div className="space-y-4">
      <p className="text-sm text-foreground/70">Racontez votre histoire en plusieurs chapitres : la rencontre, le premier voyage, la demande… Chaque chapitre peut avoir une photo.</p>
      {state.story_chapters.length === 0 && (
        <div className="text-center py-8 text-foreground/40 text-sm border border-dashed border-border">
          Aucun chapitre. Cliquez sur "Ajouter un chapitre".
        </div>
      )}
      {state.story_chapters.map((c: Chapter, i: number) => (
        <div key={c.id} className="border border-border p-4 space-y-3 bg-card">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-widest text-foreground/50">Chapitre {i + 1}</div>
            <button onClick={() => removeChapter(c.id)} className="text-destructive hover:opacity-70"><Trash2 className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Titre" value={c.title} onChange={v => updateChapter(c.id, { title: v })} />
            <Field label="Date / lieu (optionnel)" value={c.date || ""} onChange={v => updateChapter(c.id, { date: v })} />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60">Texte</label>
            <textarea rows={3} value={c.text} onChange={e => updateChapter(c.id, { text: e.target.value })}
              className="w-full bg-card border border-border py-2 px-3 mt-1" />
          </div>
          <div className="flex items-center gap-3">
            {c.photo_url && <img src={c.photo_url} className="w-16 h-16 object-cover rounded" alt="" />}
            <label className="px-3 py-2 border border-border cursor-pointer text-xs uppercase tracking-widest hover:border-gold-dark flex items-center gap-2">
              <ImageIcon className="w-3 h-3" /> {c.photo_url ? "Changer la photo" : "Ajouter une photo"}
              <input type="file" accept="image/*" className="hidden" onChange={async e => {
                const f = e.target.files?.[0]; if (!f) return;
                const url = await uploadImage(f, "couple-photos", "story");
                if (url) updateChapter(c.id, { photo_url: url });
              }} />
            </label>
          </div>
        </div>
      ))}
      <button onClick={addChapter} className="w-full py-3 border-2 border-dashed border-border hover:border-gold-dark flex items-center justify-center gap-2 text-sm">
        <Plus className="w-4 h-4" /> Ajouter un chapitre
      </button>
    </div>
  );

  const StepMairie = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Lieu (nom)" value={state.mairie_location} onChange={v => set({ mairie_location: v })} />
        <Field label="Adresse" value={state.mairie_address} onChange={v => set({ mairie_address: v })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" type="date" value={state.mairie_date} onChange={v => set({ mairie_date: v })} />
        <Field label="Heure" type="time" value={state.mairie_time} onChange={v => set({ mairie_time: v })} />
      </div>
      <Field label="Lien Google Maps (GPS)" placeholder="https://maps.google.com/?q=…" value={state.mairie_gps} onChange={v => set({ mairie_gps: v })} />
      <div>
        <label className="text-xs uppercase tracking-widest text-foreground/60">Message</label>
        <textarea rows={2} value={state.mairie_message} onChange={e => set({ mairie_message: e.target.value })}
          className="w-full bg-card border border-border py-2 px-3 mt-1" />
      </div>
      <div className="flex items-center gap-3">
        {state.mairie_image_url && <img src={state.mairie_image_url} className="w-20 h-20 object-cover rounded" alt="" />}
        <label className="px-3 py-2 border border-border cursor-pointer text-xs uppercase tracking-widest hover:border-gold-dark flex items-center gap-2">
          <ImageIcon className="w-3 h-3" /> Photo du lieu
          <input type="file" accept="image/*" className="hidden" onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            const url = await uploadImage(f, "couple-photos", "mairie");
            if (url) set({ mairie_image_url: url });
          }} />
        </label>
      </div>
    </div>
  );

  const StepVenues = (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="text-sm font-medium">Cérémonie</div>
        <Field label="GPS / Maps" value={state.ceremony_gps} onChange={v => set({ ceremony_gps: v })} placeholder="https://maps.google.com/…" />
        <Field label="Parking" value={state.ceremony_parking} onChange={v => set({ ceremony_parking: v })} />
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60">Message</label>
          <textarea rows={2} value={state.ceremony_message} onChange={e => set({ ceremony_message: e.target.value })}
            className="w-full bg-card border border-border py-2 px-3 mt-1" />
        </div>
      </div>
      <div className="space-y-3">
        <div className="text-sm font-medium">Réception</div>
        <Field label="GPS / Maps" value={state.reception_gps} onChange={v => set({ reception_gps: v })} placeholder="https://maps.google.com/…" />
        <Field label="Parking" value={state.reception_parking} onChange={v => set({ reception_parking: v })} />
        <div>
          <label className="text-xs uppercase tracking-widest text-foreground/60">Message</label>
          <textarea rows={2} value={state.reception_message} onChange={e => set({ reception_message: e.target.value })}
            className="w-full bg-card border border-border py-2 px-3 mt-1" />
        </div>
      </div>
    </div>
  );

  const StepAfrican = (
    <div className="space-y-5">
      <label className="flex items-center gap-3 cursor-pointer p-3 border border-gold-dark/30 bg-gold-dark/5 rounded">
        <input type="checkbox" checked={state.is_traditional_african} onChange={e => set({ is_traditional_african: e.target.checked })} />
        <div>
          <div className="text-sm font-medium">Activer le mode mariage traditionnel africain</div>
          <div className="text-xs text-foreground/60">Ajoute les sections Dot, Familles, Pagne, Programme et Ambiance sur votre page publique.</div>
        </div>
      </label>

      {state.is_traditional_african && (
        <div className="space-y-5">
          <ProposalTextarea label="La Dot / cérémonie coutumière" value={state.african_dot_text} onChange={v => set({ african_dot_text: v })} proposals={DOT_PROPOSALS} rows={4} />
          <ProposalTextarea label="Nos deux familles" value={state.african_families_text} onChange={v => set({ african_families_text: v })} proposals={FAMILIES_PROPOSALS} rows={4} />
          <ProposalTextarea label="Code vestimentaire / pagne" value={state.african_dresscode_text} onChange={v => set({ african_dresscode_text: v })} proposals={DRESSCODE_PROPOSALS} rows={3} />
          <div className="flex items-center gap-3">
            {state.african_pagne_image_url && <img src={state.african_pagne_image_url} className="w-20 h-20 object-cover rounded" alt="" />}
            <label className="px-3 py-2 border border-border cursor-pointer text-xs uppercase tracking-widest hover:border-gold-dark flex items-center gap-2">
              <ShirtIcon className="w-3 h-3" /> Photo du pagne officiel
              <input type="file" accept="image/*" className="hidden" onChange={async e => {
                const f = e.target.files?.[0]; if (!f) return;
                const url = await uploadImage(f, "couple-photos", "african");
                if (url) set({ african_pagne_image_url: url });
              }} />
            </label>
          </div>
          <ProposalTextarea label="Programme cérémoniel détaillé" value={state.african_program_text} onChange={v => set({ african_program_text: v })} proposals={PROGRAM_PROPOSALS} rows={6} />

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-widest text-foreground/60">Images d'ambiance (mariage traditionnel)</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {(state.african_ambiance_images || []).map((url: string, idx: number) => (
                <div key={idx} className="relative group aspect-square">
                  <img src={url} className="w-full h-full object-cover" alt="" />
                  <button onClick={() => set({ african_ambiance_images: state.african_ambiance_images.filter((_: any, i: number) => i !== idx) })}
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
                  for (const f of files) {
                    const url = await uploadImage(f, "couple-photos", "african-ambiance");
                    if (url) urls.push(url);
                  }
                  if (urls.length) set({ african_ambiance_images: [...(state.african_ambiance_images || []), ...urls] });
                }} />
              </label>
            </div>
          </div>
        </div>
      )}

      {!state.is_traditional_african && (
        <p className="text-sm text-foreground/60">Le site reste en configuration classique — activez le mode ci-dessus pour ajouter les sections traditionnelles.</p>
      )}
    </div>
  );

  const stepContent = (() => {
    switch (STEPS[stepIdx].id) {
      case "envelope": return StepEnvelope;
      case "colors":   return StepColors;
      case "music":    return StepMusic;
      case "story":    return StepStory;
      case "mairie":   return StepMairie;
      case "venues":   return StepVenues;
      case "african":  return StepAfrican;
    }
  })();

  /* ---------------- Live preview ---------------- */
  const monogram = state.envelope_monogram || `${(wedding.partner1_name||"?")[0]}&${(wedding.partner2_name||"?")[0]}`;
  const fontClass = FONT_PRESETS.find(f => f.id === state.envelope_font)?.className || "italiana";

  const LivePreview = (
    <div className="sticky top-24">
      <div className="text-xs uppercase tracking-widest text-foreground/50 mb-3 text-center">Aperçu en direct</div>
      <div className="rounded-lg overflow-hidden shadow-elegant"
        style={{
          background: `radial-gradient(ellipse at center, ${state.envelope_flap_color || "#E8DFC7"} 0%, ${state.envelope_seal_color || "#C9A96E"}22 100%)`,
          aspectRatio: "9/14",
        }}>
        <div className="h-full flex items-center justify-center p-4">
          <div className="relative w-full aspect-[1.5/1]">
            <div className="absolute inset-0 shadow-lg" style={{ backgroundColor: state.envelope_flap_color || "#E8DFC7", border: `1px solid ${state.envelope_seal_color}33` }}>
              <div className="absolute inset-2 flex flex-col items-center justify-center text-center" style={{ backgroundColor: state.envelope_paper_color || "#FFFDF8", color: state.envelope_seal_color }}>
                <div className="absolute inset-1 border" style={{ borderColor: (state.envelope_seal_color || "#C9A96E") + "55" }} />
                <img src={logoNDC} alt="" className="relative w-10 h-10 object-contain opacity-70 mb-1" />
                <div className="relative text-[8px] uppercase tracking-[0.4em] mb-1">Save the Date</div>
                <div className={`relative ${fontClass} text-base leading-tight`}>{wedding.partner1_name}</div>
                <div className={`relative ${fontClass} text-xs my-0.5 opacity-70`}>&</div>
                <div className={`relative ${fontClass} text-base leading-tight`}>{wedding.partner2_name}</div>
                <div className="relative w-8 h-px my-1.5" style={{ backgroundColor: state.envelope_seal_color }} />
                <div className="relative text-[8px] tracking-[0.3em] uppercase">
                  {wedding.wedding_date && format(parseISO(wedding.wedding_date), "d MMM yyyy", { locale: fr })}
                </div>
                {state.envelope_message && <p className="relative text-[8px] italic mt-1 px-2 opacity-80 line-clamp-2">"{state.envelope_message}"</p>}
              </div>
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: `radial-gradient(circle at 35% 35%, ${state.envelope_seal_color}ee, ${state.envelope_seal_color})`, boxShadow: `inset -2px -2px 4px rgba(0,0,0,0.4)` }}>
              <div className={`${fontClass} text-[9px] tracking-tight`} style={{ color: "#F5E6C8", textShadow: "1px 1px 2px rgba(0,0,0,0.5)" }}>{monogram}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 rounded p-4 text-center" style={{ backgroundColor: state.background_color, color: state.text_color }}>
        <div className="text-[10px] uppercase tracking-[0.4em]" style={{ color: state.accent_color }}>Site web</div>
        <div className="display text-lg mt-1">{wedding.partner1_name} & {wedding.partner2_name}</div>
        <div className="w-10 h-px mx-auto my-2" style={{ backgroundColor: state.accent_color }} />
        <div className="text-xs opacity-80">{wedding.wedding_date && format(parseISO(wedding.wedding_date), "EEEE d MMMM yyyy", { locale: fr })}</div>
      </div>
      <a href={`/invitation/${wedding.slug}`} target="_blank" rel="noreferrer"
        className="block mt-3 text-center text-xs uppercase tracking-widest text-gold-dark hover:underline">Ouvrir la nouvelle page →</a>
    </div>
  );

  /* ---------------- Layout ---------------- */
  if (mode === "wizard") {
    const Icon = STEPS[stepIdx].icon;
    return (
      <DashboardLayout title="Personnaliser l'invitation">
        {PublishedBanner}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6 lg:gap-10">
          <div>
            {/* Progress */}
            <div className="flex items-center gap-1 mb-6">
              {STEPS.map((s, i) => (
                <div key={s.id} className={`flex-1 h-1 rounded ${i <= stepIdx ? "bg-gold-dark" : "bg-border"}`} />
              ))}
            </div>
            <div className="flex items-center gap-3 mb-2">
              <Icon className="w-5 h-5 text-gold-dark" />
              <div className="text-xs uppercase tracking-widest text-foreground/60">Étape {stepIdx + 1} / {STEPS.length}</div>
            </div>
            <h2 className="display text-2xl md:text-3xl mb-6">{STEPS[stepIdx].title}</h2>

            {stepContent}

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
              <button onClick={() => setStepIdx(Math.max(0, stepIdx - 1))} disabled={stepIdx === 0}
                className="px-4 py-2 text-sm flex items-center gap-2 disabled:opacity-30">
                <ChevronLeft className="w-4 h-4" /> Précédent
              </button>
              <button onClick={() => { setMode("panel"); saveAll({ customization_completed: true }); }}
                className="text-xs text-foreground/60 hover:text-foreground underline">
                Passer en mode panneau libre
              </button>
              <button onClick={next} disabled={saving}
                className="px-6 py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : stepIdx >= STEPS.length - 1 ? <><Check className="w-4 h-4" /> Terminer</> : <>Suivant <ChevronRight className="w-4 h-4" /></>}
              </button>
            </div>
          </div>
          <div className="hidden lg:block">{LivePreview}</div>
        </div>
      </DashboardLayout>
    );
  }

  /* ---------------- Panel mode (free editing) ---------------- */
  return (
    <DashboardLayout title="Personnaliser l'invitation">
      {PublishedBanner}
      <div className="grid lg:grid-cols-[1fr_340px] gap-6 lg:gap-10">
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4 text-gold-dark" />
              Mode panneau libre — modifiez n'importe quelle section
            </div>
            <button onClick={() => { setMode("wizard"); setStepIdx(0); }}
              className="text-xs text-foreground/60 hover:text-foreground underline">Reprendre le wizard guidé</button>
          </div>
          {STEPS.map((s, i) => (
            <details key={s.id} className="border border-border bg-card" open={i === 0}>
              <summary className="px-4 py-3 flex items-center gap-3 cursor-pointer hover:bg-secondary/30">
                <s.icon className="w-4 h-4 text-gold-dark" />
                <span className="font-medium">{s.title}</span>
              </summary>
              <div className="p-4 border-t border-border">
                {s.id === "envelope" && StepEnvelope}
                {s.id === "colors" && StepColors}
                {s.id === "music" && StepMusic}
                {s.id === "story" && StepStory}
                {s.id === "mairie" && StepMairie}
                {s.id === "venues" && StepVenues}
              </div>
            </details>
          ))}
          <div className="flex justify-end pt-4">
            <button onClick={() => saveAll()} disabled={saving}
              className="px-6 py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest flex items-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Enregistrer
            </button>
          </div>
        </div>
        <div className="hidden lg:block">{LivePreview}</div>
      </div>
    </DashboardLayout>
  );
}

/* ---------------- Small helpers ---------------- */
function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-foreground/60">{label}</label>
      <input type={type} value={value || ""} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-card border border-border py-2 px-3 mt-1" />
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-foreground/60">{label}</label>
      <div className="flex items-center gap-2 mt-1">
        <input type="color" value={value || "#000000"} onChange={e => onChange(e.target.value)} className="w-12 h-10 cursor-pointer border border-border bg-transparent" />
        <input type="text" value={value || ""} onChange={e => onChange(e.target.value)} className="flex-1 bg-card border border-border py-2 px-3 font-mono text-xs uppercase" />
      </div>
    </div>
  );
}

function ProposalTextarea({ label, value, onChange, proposals, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; proposals: string[]; rows?: number }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs uppercase tracking-widest text-foreground/60">{label}</label>
        <details className="text-xs">
          <summary className="cursor-pointer text-gold-dark hover:underline">Voir des propositions</summary>
          <div className="mt-2 space-y-2 p-3 bg-secondary/30 border border-border max-w-md">
            {proposals.map((p, i) => (
              <button key={i} type="button" onClick={() => onChange(p)}
                className="block w-full text-left text-xs p-2 bg-card border border-border hover:border-gold-dark whitespace-pre-line">
                {p}
              </button>
            ))}
          </div>
        </details>
      </div>
      <textarea rows={rows} value={value || ""} onChange={e => onChange(e.target.value)}
        className="w-full bg-card border border-border py-2 px-3" />
    </div>
  );
}
