import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Music, Eye, EyeOff, ImagePlus, Loader2, Plus, Trash2, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getInvitationTemplate, isLovus } from "@/invitations/registry";
import { InvitationRenderer } from "@/invitations/InvitationRenderer";
import { lovusThemeOverrides, toWeddingData } from "@/invitations/mapWedding";
import { INVITATION_FONTS, resolveTheme } from "@/invitations/theme";
import { PhotoFitDialog } from "@/components/dashboard/PhotoFitDialog";
import RichTextEditor from "@/components/dashboard/RichTextEditor";
import { HexColorInput } from "@/components/dashboard/HexColorInput";
import { LOVUS_LIMITS, LOVUS_SECTIONS, STORY_SHAPES, photoFitOf, resolveLovusContent, resolveLovusOrder, type LovusContent, type LovusSectionId } from "@/invitations/lovusContent";
import type { InvitationTheme } from "@/invitations/types";

const lbl = "text-[11px] uppercase tracking-widest text-foreground/60 block mb-1";
const inp = "w-full bg-background border border-border px-3 py-2 text-sm focus:outline-none focus:border-gold-dark";

function useUpload(weddingId?: string) {
  return async (file: File) => {
    if (!weddingId) return "";
    const path = `${weddingId}/lovus/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
    const { error } = await supabase.storage.from("couple-photos").upload(path, file, { upsert: true });
    if (error) { toast.error("Envoi de la photo impossible"); return ""; }
    return supabase.storage.from("couple-photos").getPublicUrl(path).data.publicUrl;
  };
}

function Txt({ label, value, onChange, area }: { label: string; value: string; onChange: (v: string) => void; area?: boolean }) {
  return (
    <label className="block">
      <span className={lbl}>{label}</span>
      {area ? <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={inp} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} className={inp} />}
    </label>
  );
}

function Photo({ label, value, onChange, upload, hint, onAdjust, fitted }: { label: string; value: string; onChange: (v: string) => void; upload: (f: File) => Promise<string>; hint?: string; onAdjust?: (url: string) => void; fitted?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className={lbl}>{label}</span>
      <div className="flex items-center gap-3">
        <div className="w-20 h-14 bg-muted border border-border overflow-hidden flex items-center justify-center text-[10px] text-foreground/50 text-center">
          {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : (hint || "Photo du modèle")}
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => ref.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} Changer
        </Button>
        {value && onAdjust && <Button type="button" size="sm" variant={fitted ? "default" : "outline"} onClick={() => onAdjust(value)}><Wand2 className="w-4 h-4" /> {fitted ? "Ajustée" : "Ajuster"}</Button>}
        {value && <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}><X className="w-4 h-4" /></Button>}
        <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
          setBusy(true); const url = await upload(f); setBusy(false); if (url) { onChange(url); onAdjust?.(url); }
        }} />
      </div>
    </div>
  );
}

function PhotoList({ label, value, onChange, upload, max, onAdjust, fitted }: { label: string; value: string[]; onChange: (v: string[]) => void; upload: (f: File) => Promise<string>; max: number; onAdjust?: (url: string) => void; fitted?: (url: string) => boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className={lbl}>{label} ({value.length}/{max})</span>
      <div className="flex flex-wrap gap-2">
        {value.map((u, i) => (
          <div key={u + i} className="w-20">
            <div className="relative w-20 h-14 border border-border overflow-hidden">
              <img src={u} alt="" className="w-full h-full object-cover" />
              <button type="button" aria-label="Retirer" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute top-0.5 right-0.5 bg-background/90 rounded-full p-0.5"><X className="w-3 h-3" /></button>
            </div>
            {onAdjust && (
              <button type="button" onClick={() => onAdjust(u)} className="mt-1 w-full flex items-center justify-center gap-1 border border-border text-[10px] py-0.5 hover:border-gold-dark">
                <Wand2 className="w-3 h-3" /> {fitted?.(u) ? "Ajustée" : "Ajuster"}
              </button>
            )}
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => ref.current?.click()} className="w-20 h-14 border border-dashed border-border flex items-center justify-center text-foreground/60">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          </button>
        )}
      </div>
      {value.length === 0 && <p className="text-[11px] text-foreground/50 mt-1">Vide : les photos d'exemple du modèle s'affichent.</p>}
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={async (e) => {
        const files = Array.from(e.target.files || []).slice(0, max - value.length); e.target.value = "";
        setBusy(true); const out: string[] = [];
        for (const f of files) { const u = await upload(f); if (u) out.push(u); }
        setBusy(false); onChange([...value, ...out]);
        if (onAdjust && out[0]) onAdjust(out[0]);
      }} />
    </div>
  );
}

function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
}

/** Percentage control: − / + buttons, a slider and optional quick presets. */
function Pct({ label, value, onChange, min, max, step, presets, small }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; presets?: [number, string][]; small?: boolean }) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className={small ? "text-[11px] text-foreground/60" : lbl}>{label} : {value} %</span>
        <div className="flex gap-1">
          <button type="button" aria-label={`${label} : moins`} onClick={() => onChange(clamp(value - step))} className="w-6 h-6 border border-border text-xs leading-none">−</button>
          <button type="button" aria-label={`${label} : plus`} onClick={() => onChange(clamp(value + step))} className="w-6 h-6 border border-border text-xs leading-none">+</button>
        </div>
      </div>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
      {presets && <div className="flex flex-wrap gap-1 mt-1">{presets.map(([v, l]) => <Button key={v} type="button" size="sm" variant={value === v ? "default" : "outline"} onClick={() => onChange(v)}>{l}</Button>)}</div>}
    </div>
  );
}

function Plain({ children }: { children: React.ReactNode }) { return <>{children}</>; }

export default function LovusEditor() { return <LovusEditorPanel />; }

export function LovusEditorPanel({ embedded, onSaved }: { embedded?: boolean; onSaved?: () => void }) {
  const { wedding, refresh } = useWedding();
  const w = wedding as any;
  const tplId = isLovus(w?.invitation_template) ? w.invitation_template : "lovus";
  const tpl = getInvitationTemplate(tplId);
  const upload = useUpload(w?.id);
  const [c, setC] = useState<LovusContent | null>(null);
  const [theme, setTheme] = useState<InvitationTheme | null>(null);
  const [open, setOpen] = useState<string>("order");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [fitUrl, setFitUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!w?.id || c) return;
    setC(resolveLovusContent(w.invitation_content));
    if (tpl) setTheme(resolveTheme(tpl.defaultTheme, w.invitation_theme));
  }, [w?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Changes saved elsewhere (e.g. "Afficher sur le site" in Ma page) are picked up while nothing is being edited.
  useEffect(() => { if (w?.id && c && !dirty) setC(resolveLovusContent(w.invitation_content)); }, [w?.invitation_content]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof LovusContent>(k: K, patch: Partial<LovusContent[K]>) => {
    setC((p) => p && ({ ...p, [k]: Array.isArray(p[k]) ? patch : { ...(p[k] as object), ...patch } }));
    setDirty(true);
  };
  const data = useMemo(() => (w && c ? { ...toWeddingData(w, null), content: c as unknown as Record<string, unknown> } : null), [w, c]);
  const Wrap = embedded ? Plain : DashboardLayout;

  if (!w || !c || !theme || !data || !tpl) return <Wrap><div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div></Wrap>;

  const toggle = (id: LovusSectionId) => { setC({ ...c, hidden: c.hidden.includes(id) ? c.hidden.filter((h) => h !== id) : [...c.hidden, id] }); setDirty(true); };
  const blocks = c.blocks;
  const setLayout = (patch: Partial<LovusContent["layout"]>) => { setC({ ...c, layout: { ...c.layout, ...patch } }); setDirty(true); };
  const splitHero = tplId === "lovus" && c.display.hero_split;
  const setBlocks = (b: LovusContent["blocks"]) => { setC({ ...c, blocks: b, order: resolveLovusOrder(c.order.filter((k) => !k.startsWith("block:") || b.some((x) => `block:${x.id}` === k)), b) }); setDirty(true); };
  const move = (i: number, d: number) => { const n = [...c.order]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setC({ ...c, order: n }); setDirty(true); };
  const labelOf = (k: string) => k.startsWith("block:") ? `➕ ${blocks.find((b) => `block:${b.id}` === k)?.title || "Section ajoutée"}` : LOVUS_SECTIONS.find((s) => s.id === k)?.label || k;
  const addSection = () => { const id = crypto.randomUUID(); const b = [...blocks, { id, after: "gallery" as const, title: "Nouvelle section", text: "", button: "", url: "" }]; setC({ ...c, blocks: b, order: [...c.order.filter((k) => k !== "rsvp"), `block:${id}`, ...(c.order.includes("rsvp") ? ["rsvp"] : [])] }); setOpen("blocks"); setDirty(true); };

  const save = async () => {
    for (const b of c.blocks) if (b.button && !/^https?:\/\//i.test(b.url || "")) { toast.error(`Le lien du bouton « ${b.button} » doit commencer par https://`); return; }
    setSaving(true);
    const { error } = await supabase.from("weddings").update({ invitation_content: c, invitation_theme: theme, invitation_template: tplId } as any).eq("id", w.id);
    setSaving(false);
    if (error) { toast.error("Enregistrement impossible"); return; }
    setDirty(false); toast.success("Invitation enregistrée"); refresh?.(); onSaved?.();
  };

  const Panel = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => {
    const canHide = id !== "gifts" && LOVUS_SECTIONS.some((s) => s.id === id && s.id !== "hero");
    const hidden = canHide && c.hidden.includes(id as LovusSectionId);
    return (
      <div className="border border-border bg-card">
        <div className="flex items-center">
          <button type="button" onClick={() => setOpen(open === id ? "" : id)} className={`flex-1 text-left px-4 py-3 text-sm font-medium ${hidden ? "opacity-50" : ""}`}>{label}</button>
          {canHide && (
            <button type="button" onClick={() => toggle(id as LovusSectionId)} className="px-3 py-3 text-xs flex items-center gap-1 text-foreground/70" title={hidden ? "Afficher" : "Masquer"}>
              {hidden ? <span className="flex items-center gap-1 text-destructive font-medium"><EyeOff className="w-4 h-4" /> Masquée</span> : <><Eye className="w-4 h-4" /> Visible</>}
            </button>
          )}
        </div>
        {open === id && <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
          {hidden && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs">
              <span>Cette section est masquée : vos invités ne la voient pas.</span>
              <Button type="button" size="sm" onClick={() => toggle(id as LovusSectionId)}><Eye className="w-4 h-4" /> Afficher</Button>
            </div>
          )}
          {children}
        </div>}
      </div>
    );
  };

  return (
    <Wrap>
      <div className={`flex flex-wrap items-center justify-between gap-3 mb-4 ${embedded ? "sticky top-16 z-10 bg-background py-2" : ""}`}>
        <div>
          <h1 className={embedded ? "display text-xl" : "display text-3xl"}>Personnaliser {tpl.name}</h1>
          <p className="text-sm text-foreground/60">Chaque texte, photo, bouton et couleur se modifie ici. Les prénoms, la date, les lieux, le programme, les hébergements et la palette du site viennent de « Ma page ».</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open(`/${w.slug}`, "_blank")}><ExternalLink className="w-4 h-4" /> Voir en ligne</Button>
          <Button onClick={save} disabled={saving || !dirty}>{saving && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer</Button>
        </div>
      </div>

      <div className={embedded ? "" : "grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-6"}>
        <div className="space-y-2">
          {Panel({ id: "order", label: "↕️ Ordre des sections", children: <>
            <p className="text-xs text-foreground/60">Glissez les sections ou utilisez les flèches. Le diaporama reste en haut et le pied de page en bas.</p>
            <ol className="space-y-1">
              {c.order.map((k, i) => (
                <li key={k} draggable onDragStart={() => setDragIdx(i)} onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (dragIdx === null || dragIdx === i) return; const n = [...c.order]; const [m] = n.splice(dragIdx, 1); n.splice(i, 0, m); setC({ ...c, order: n }); setDirty(true); setDragIdx(null); }}
                  className={`flex items-center gap-2 border border-border bg-background px-2 py-1.5 text-sm ${k !== "gifts" && c.hidden.includes(k as LovusSectionId) ? "opacity-50" : ""}`}>
                  <GripVertical className="w-4 h-4 text-foreground/40 cursor-grab shrink-0" />
                  <span className="flex-1 truncate">{labelOf(k)}</span>
                  {!k.startsWith("block:") && k !== "gifts" && (
                    <button type="button" onClick={() => toggle(k as LovusSectionId)} title={c.hidden.includes(k as LovusSectionId) ? "Afficher" : "Masquer"} className="p-1">
                      {c.hidden.includes(k as LovusSectionId) ? <EyeOff className="w-4 h-4 text-destructive" /> : <Eye className="w-4 h-4 text-foreground/50" />}
                    </button>
                  )}
                  <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" aria-label="Descendre" disabled={i === c.order.length - 1} onClick={() => move(i, 1)} className="p-1 disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                </li>
              ))}
            </ol>
            <Button size="sm" variant="outline" onClick={addSection}><Plus className="w-4 h-4" /> Ajouter une section</Button>
          </> })}

          {Panel({ id: "theme", label: "🎨 Couleurs et polices", children: <>
            <p className="text-xs text-foreground/60">Les boutons et le fond suivent la « Palette personnalisée » de Ma page (couleur principale et couleur fond).</p>
            <div className="grid grid-cols-3 gap-2">
              {([["primary", "Couleur des textes"]] as const).map(([k, l]) => (
                <div key={k} className="text-xs"><span className={lbl}>{l}</span>
                  <HexColorInput label={l} value={theme[k]} onChange={(hex) => { setTheme({ ...theme, [k]: hex }); setDirty(true); }} />
                </div>
              ))}
            </div>
            {([["headingFont", "Police des titres"], ["bodyFont", "Police du texte"]] as const).map(([k, l]) => (
              <label key={k} className="block"><span className={lbl}>{l}</span>
                <select value={theme[k]} onChange={(e) => { setTheme({ ...theme, [k]: e.target.value }); setDirty(true); }} className={inp}>
                  {INVITATION_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </label>
            ))}
            <Button size="sm" variant="ghost" onClick={() => { setTheme(tpl.defaultTheme); setDirty(true); }}>Couleurs d'origine</Button>
          </> })}

          {Panel({ id: "sizes", label: "🔠 Taille du texte et espacements", children: <>
            <p className="text-xs text-foreground/60">Agrandissez ou réduisez le texte sur tout le site, et rapprochez les sections pour supprimer les grands espaces vides. Chaque partie peut aussi avoir son propre réglage.</p>
            <div className="border border-border p-3 space-y-3 bg-background">
              <Pct label="Taille du texte — tout le site" value={c.layout.font} min={LOVUS_LIMITS.font[0]} max={LOVUS_LIMITS.font[1]} step={5}
                onChange={(v) => setLayout({ font: v })} />
              <Pct label="Espace entre les sections — tout le site" value={c.layout.spacing} min={LOVUS_LIMITS.spacing[0]} max={LOVUS_LIMITS.spacing[1]} step={5}
                onChange={(v) => setLayout({ spacing: v })} presets={[[30, "Très serré"], [60, "Serré"], [100, "Normal"]]} />
            </div>
            <span className={lbl}>Partie par partie</span>
            <div className="space-y-2">
              {["hero", ...c.order, "footer"].map((k) => {
                const s = c.layout.sections[k] || { font: 100, space: 100 };
                const setPart = (patch: Partial<typeof s>) => {
                  const next = { ...s, ...patch }; const sections = { ...c.layout.sections };
                  if (next.font === 100 && next.space === 100) delete sections[k]; else sections[k] = next;
                  setLayout({ sections });
                };
                const name = k === "hero" ? LOVUS_SECTIONS[0].label : k === "footer" ? "Pied de page" : labelOf(k);
                return (
                  <div key={k} className={`border border-border p-2 bg-background ${k !== "gifts" && c.hidden.includes(k as LovusSectionId) ? "opacity-50" : ""}`}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-medium truncate">{name}</span>
                      {(s.font !== 100 || s.space !== 100) && <button type="button" className="text-[11px] underline text-foreground/60" onClick={() => setPart({ font: 100, space: 100 })}>Réinitialiser</button>}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Pct small label="Texte" value={s.font} min={LOVUS_LIMITS.sectionFont[0]} max={LOVUS_LIMITS.sectionFont[1]} step={5} onChange={(v) => setPart({ font: v })} />
                      <Pct small label="Espace" value={s.space} min={LOVUS_LIMITS.sectionSpace[0]} max={LOVUS_LIMITS.sectionSpace[1]} step={10} onChange={(v) => setPart({ space: v })} />
                    </div>
                  </div>
                );
              })}
            </div>
            <Button size="sm" variant="ghost" onClick={() => setLayout({ font: 100, spacing: 100, sections: {} })}>Tout remettre comme à l'origine</Button>
          </> })}

          {Panel({ id: "hero", label: LOVUS_SECTIONS[0].label, children: <>
            <Txt label="Bouton RSVP de l'entête" value={c.header.rsvp_label} onChange={(v) => set("header", { rsvp_label: v })} />
            <Check label="Activer le diaporama" value={c.hero.slideshow} onChange={(v) => set("hero", { slideshow: v })} />
            {c.hero.slideshow ? <PhotoList label="Photos du diaporama" value={c.hero.slides} onChange={(v) => set("hero", { slides: v })} upload={upload} max={5} onAdjust={setFitUrl} fitted={(u) => photoFitOf(c.hero, u).fit} />
              : <Photo label="Photo unique d'accueil" value={c.hero.photo || c.hero.slides[0] || data.photos.main || ""} onChange={(v) => set("hero", { photo: v })} upload={upload} onAdjust={setFitUrl} fitted={photoFitOf(c.hero, c.hero.photo || c.hero.slides[0] || data.photos.main || "").fit} />}
            <p className="text-[11px] text-foreground/50">« Ajuster » : la photo s'affiche en entier sur ordinateur (sans couper les têtes) sur un fond flouté réglable.</p>
            <PhotoFitDialog src={fitUrl} value={fitUrl ? c.hero.fits[fitUrl] : undefined} onClose={() => setFitUrl(null)}
              onApply={(v) => fitUrl && set("hero", { fits: { ...c.hero.fits, [fitUrl]: v } })} />
            {tplId === "lovus" && <Check label="Photos encadrées en haut, texte en dessous (décoché : texte sur la photo)" value={c.display.hero_split} onChange={(v) => set("display", { hero_split: v })} />}
            <Txt label="Grand titre (vide = vos prénoms)" value={c.hero.title} onChange={(v) => set("hero", { title: v })} />
            {splitHero ? <Txt label="Texte sous les prénoms" value={c.hero.subtitle} onChange={(v) => set("hero", { subtitle: v })} />
              : <Txt label="Petit titre" value={c.hero.eyebrow} onChange={(v) => set("hero", { eyebrow: v })} />}
            <Txt label="Texte du bouton" value={c.hero.button} onChange={(v) => set("hero", { button: v })} />
            <div className="border border-border p-3 space-y-2 bg-background">
              <span className={lbl}>{splitHero ? "Textes affichés sous les photos" : "Textes affichés sur la photo"}</span>
              <Check label={splitHero ? "Texte sous les prénoms" : "Petit titre"} value={c.display.hero_eyebrow} onChange={(v) => set("display", { hero_eyebrow: v })} />
              <Check label="Prénoms / grand titre" value={c.display.hero_names} onChange={(v) => set("display", { hero_names: v })} />
              <Check label="Date" value={c.display.hero_date} onChange={(v) => set("display", { hero_date: v })} />
              <Check label="Bouton" value={c.display.hero_button} onChange={(v) => set("display", { hero_button: v })} />
              {!splitHero && <><div className="flex gap-2 pt-2">
                {[[-50, "En haut"], [0, "Au milieu"], [50, "En bas"]].map(([value, label]) => <Button key={value} type="button" size="sm" variant={c.display.hero_offset === value ? "default" : "outline"} onClick={() => set("display", { hero_offset: Number(value) })}>{label}</Button>)}
              </div>
              <label className="block pt-1"><span className={lbl}>Position des textes : {c.display.hero_offset + 50} %</span>
                <input aria-label="Position des textes" type="range" min={-50} max={50} step={1} value={c.display.hero_offset} onChange={(e) => set("display", { hero_offset: Number(e.target.value) })} className="w-full" />
              </label></>}
            </div>
            <div className="border border-border p-3 space-y-2 bg-background">
              <span className={lbl}>Prénoms ailleurs sur la page</span>
              <Check label="En haut (barre d'entête)" value={c.display.header_names} onChange={(v) => set("display", { header_names: v })} />
              <Check label="Au milieu (au-dessus du compte à rebours)" value={c.display.middle_names} onChange={(v) => set("display", { middle_names: v })} />
              <Check label="Sous les photos des mariés" value={c.display.couple_names} onChange={(v) => set("display", { couple_names: v })} />
              <Check label="Pied de page" value={c.display.footer_names} onChange={(v) => set("display", { footer_names: v })} />
            </div>
          </> })}

          {Panel({ id: "story", label: "Notre histoire", children: <>
            <p className="text-xs text-foreground/60">Une photo sur le côté (sur ordinateur) et votre petit texte. Sur téléphone, la photo passe au-dessus.</p>
            <Txt label="Titre" value={c.story.title} onChange={(v) => set("story", { title: v })} />
            <div className="block"><span className={lbl}>Votre histoire</span><RichTextEditor value={c.story.text} onChange={(v) => set("story", { text: v })} placeholder="Racontez votre histoire…" minHeight={120} /></div>
            <Photo label="Photo" value={c.story.photo} onChange={(v) => set("story", { photo: v })} upload={upload} hint="Aucune" />
            <div className="grid grid-cols-2 gap-2">
              <label className="block"><span className={lbl}>Forme de la photo</span>
                <select value={c.story.shape} onChange={(e) => set("story", { shape: e.target.value })} className={inp}>
                  {STORY_SHAPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
              </label>
              <label className="block"><span className={lbl}>Côté de la photo</span>
                <select value={c.story.side} onChange={(e) => set("story", { side: e.target.value })} className={inp}>
                  <option value="left">À gauche</option><option value="right">À droite</option>
                </select>
              </label>
            </div>
            {!c.story.text && !c.story.photo && <p className="text-[11px] text-foreground/50">La section apparaît dès qu'un texte ou une photo est ajouté.</p>}
          </> })}

          {Panel({ id: "couple", label: "Les mariés", children: <>
            <Photo label="Photo mariée" value={c.couple.bride_photo} onChange={(v) => set("couple", { bride_photo: v })} upload={upload} />
            <Txt label="Texte sous la mariée" value={c.couple.bride_text} onChange={(v) => set("couple", { bride_text: v })} area />
            <Photo label="Photo marié" value={c.couple.groom_photo} onChange={(v) => set("couple", { groom_photo: v })} upload={upload} />
            <Txt label="Texte sous le marié" value={c.couple.groom_text} onChange={(v) => set("couple", { groom_text: v })} area />
            <Txt label="Message d'invitation (vide = celui de Ma page)" value={c.couple.message} onChange={(v) => set("couple", { message: v })} area />
          </> })}

          {Panel({ id: "quote", label: "Citation", children: <>
            <Txt label="Citation" value={c.quote.text} onChange={(v) => set("quote", { text: v })} area />
            <Txt label="Auteur" value={c.quote.author} onChange={(v) => set("quote", { author: v })} />
            <Photo label="Photo d'arrière-plan" value={c.quote.background} onChange={(v) => set("quote", { background: v })} upload={upload} />
          </> })}

          {Panel({ id: "countdown", label: "Compte à rebours", children: <>
            <Txt label="Titre" value={c.countdown.title} onChange={(v) => set("countdown", { title: v })} />
          </> })}

          {Panel({ id: "events", label: "Lieux", children: <>
            <Txt label="Titre cérémonie" value={c.events.ceremony_title} onChange={(v) => set("events", { ceremony_title: v })} />
            <Photo label="Photo cérémonie" value={c.events.ceremony_photo} onChange={(v) => set("events", { ceremony_photo: v })} upload={upload} />
            <Txt label="Titre réception" value={c.events.reception_title} onChange={(v) => set("events", { reception_title: v })} />
            <Photo label="Photo réception" value={c.events.reception_photo} onChange={(v) => set("events", { reception_photo: v })} upload={upload} />
            <Txt label="Texte du bouton itinéraire" value={c.events.map_button} onChange={(v) => set("events", { map_button: v })} />
          </> })}

          {Panel({ id: "program", label: "Programme", children: <>
            <Txt label="Titre" value={c.program.title} onChange={(v) => set("program", { title: v })} />
            <p className="text-xs text-foreground/60">Les étapes (heure, titre, description) viennent de votre programme dans « Ma page ». Ajoutez une photo par étape :</p>
            {(data.program.length ? data.program : [{ title: "Étape 1" } as any]).map((st, i) => (
              <Photo key={i} label={`${st.time ? st.time + " · " : ""}${st.title}`} value={c.program.step_photos[i] || ""} upload={upload}
                onChange={(v) => { const a = [...c.program.step_photos]; while (a.length <= i) a.push(""); a[i] = v; set("program", { step_photos: a }); }} />
            ))}
          </> })}

          {Panel({ id: "gallery", label: "Galerie", children: <>
            <Txt label="Titre" value={c.gallery.title} onChange={(v) => set("gallery", { title: v })} />
            <p className="text-xs text-foreground/60">Deux onglets bien séparés : chacun a ses propres photos. Un onglet sans photo n'apparaît pas.</p>
            <div className="border border-border p-3 space-y-2 bg-background">
              <Txt label="Nom de l'onglet 1" value={c.gallery.tab1} onChange={(v) => set("gallery", { tab1: v })} />
              <PhotoList label={`Photos « ${c.gallery.tab1 || "Notre mariage"} »`} value={c.gallery.photos} onChange={(v) => set("gallery", { photos: v })} upload={upload} max={12} />
            </div>
            <div className="border border-border p-3 space-y-2 bg-background">
              <Txt label="Nom de l'onglet 2" value={c.gallery.tab2} onChange={(v) => set("gallery", { tab2: v })} />
              <PhotoList label={`Photos « ${c.gallery.tab2 || "Nos moments"} »`} value={c.gallery.photos2} onChange={(v) => set("gallery", { photos2: v })} upload={upload} max={12} />
            </div>
          </> })}

          {Panel({ id: "palette", label: "Palette de couleurs", children: <>
            <Txt label="Titre" value={c.palette.title} onChange={(v) => set("palette", { title: v })} />
            <Txt label="Texte (vide = texte de Ma page)" value={c.palette.text} onChange={(v) => set("palette", { text: v })} area />
            <p className="text-xs text-foreground/60">Les pastilles et la photo d'inspiration viennent de « Palette de couleurs du mariage » (onglet Design). Ajoutez ici jusqu'à 2 photos.</p>
            <PhotoList label="Photos d'inspiration" value={c.palette.photos} onChange={(v) => set("palette", { photos: v.slice(0, 2) })} upload={upload} max={2} />
          </> })}

          {Panel({ id: "stay", label: "Hébergements", children: <>
            <p className="text-xs text-foreground/60">Les adresses viennent de l'onglet « Hébergements » de Ma page.</p>
            <Txt label="Titre" value={c.stay.title} onChange={(v) => set("stay", { title: v })} />
            <Txt label="Petite phrase" value={c.stay.text} onChange={(v) => set("stay", { text: v })} area />
            <Txt label="Texte du lien" value={c.stay.button} onChange={(v) => set("stay", { button: v })} />
          </> })}

          {Panel({ id: "gifts", label: "Cadeaux et dons", children: <>
            <Button asChild variant="outline"><a href="/dashboard/cadeaux">Cadeaux & dons</a></Button>
            <Txt label="Titre" value={c.gifts.title} onChange={(v) => set("gifts", { title: v })} />
            <Txt label="Petite phrase" value={c.gifts.text} onChange={(v) => set("gifts", { text: v })} area />
          </> })}

          <div className="border border-border bg-card px-4 py-3 text-xs text-foreground/70 flex gap-2"><Music className="w-4 h-4 shrink-0" /> La musique se règle dans « Ma page » → Musique (activer + importer). Un bouton musique s'affiche en bas à droite ; avec « Lecture auto », elle démarre au premier toucher de l'invité (les navigateurs interdisent le son avant).</div>

          {Panel({ id: "rsvp", label: "Réponse (RSVP)", children: <>
            <p className="text-xs text-foreground/60">Le formulaire est celui de Noces de Cana : liste d'invités, accompagnants, menus, régimes et vos questions — aux couleurs du modèle.</p>
            <Txt label="Titre" value={c.rsvp.title} onChange={(v) => set("rsvp", { title: v })} />
            <Txt label="Texte d'introduction" value={c.rsvp.intro} onChange={(v) => set("rsvp", { intro: v })} area />
            <Txt label="Texte du bouton" value={c.rsvp.button} onChange={(v) => set("rsvp", { button: v })} />
          </> })}

          {Panel({ id: "footer", label: "Pied de page", children: <>
            <Txt label="Texte" value={c.footer.text} onChange={(v) => set("footer", { text: v })} area />
            <Txt label="Texte du bouton" value={c.footer.button} onChange={(v) => set("footer", { button: v })} />
          </> })}

          {Panel({ id: "blocks", label: `➕ Sections ajoutées (${blocks.length})`, children: <>
            <p className="text-xs text-foreground/60">Ajoutez un texte, une photo et un bouton avec lien (cagnotte, hébergement, formulaire…) où vous voulez.</p>
            {blocks.map((b, i) => {
              const up = (patch: Partial<typeof b>) => setBlocks(blocks.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div key={b.id} className="border border-border p-3 space-y-2 bg-background">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-xs text-foreground/60">Section ajoutée {i + 1} — placez-la dans « Ordre des sections »</span>
                    <button type="button" aria-label="Supprimer" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4 text-destructive" /></button>
                  </div>
                  <Txt label="Titre" value={b.title} onChange={(v) => up({ title: v })} />
                  <Txt label="Texte" value={b.text} onChange={(v) => up({ text: v })} area />
                  <Photo label="Photo (facultatif)" value={b.image || ""} onChange={(v) => up({ image: v })} upload={upload} hint="Aucune" />
                  <div className="grid grid-cols-2 gap-2">
                    <Txt label="Texte du bouton" value={b.button || ""} onChange={(v) => up({ button: v })} />
                    <Txt label="Lien (https://…)" value={b.url || ""} onChange={(v) => up({ url: v })} />
                  </div>
                </div>
              );
            })}
            <Button size="sm" variant="outline" onClick={addSection}><Plus className="w-4 h-4" /> Ajouter une section</Button>
          </> })}
        </div>

        {!embedded && <div className="lg:sticky lg:top-20 self-start">
          <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Aperçu en direct {dirty && "· non enregistré"}</div>
          <div className="relative w-[375px] max-w-full h-[720px] mx-auto overflow-y-auto overflow-x-hidden border border-border rounded-xl [transform:translateZ(0)]">
            <InvitationRenderer template={tpl} data={data} themeOverrides={{ ...theme, ...lovusThemeOverrides({ primary_color: w.primary_color, secondary_color: w.secondary_color }) }} preview />
          </div>
        </div>}
      </div>
    </Wrap>
  );
}
