import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ImageUploadField } from "@/components/dashboard/ImageUploadField";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { QRCodeCanvas } from "qrcode.react";
import { Loader2, Sparkles, Check, Trash2, Download, Copy, Globe, EyeOff, Mic, Video as VideoIcon, ExternalLink, QrCode } from "lucide-react";
import { toast } from "sonner";

const TABS = [
  { k: "pending", label: "À trier" },
  { k: "approved", label: "Publics" },
  { k: "couple", label: "Avec les mariés" },
  { k: "all", label: "Tous" },
] as const;

function ShareCard({ title, desc, url, fileName, framedTitle, wedding }: any) {
  const ref = useRef<HTMLDivElement>(null);
  const copy = async () => { await navigator.clipboard.writeText(url); toast.success("Lien copié"); };
  const download = () => {
    const canvas = ref.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = 800; out.height = 1000;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#FAF7F2"; ctx.fillRect(0, 0, 800, 1000);
    ctx.strokeStyle = "#C9A96E"; ctx.lineWidth = 3; ctx.strokeRect(40, 40, 720, 920);
    ctx.fillStyle = "#1A1A1A"; ctx.textAlign = "center";
    ctx.font = "italic 44px serif"; ctx.fillText(framedTitle, 400, 140);
    ctx.font = "18px sans-serif"; ctx.fillStyle = "#666";
    ctx.fillText(`${wedding.partner1_name} & ${wedding.partner2_name}`, 400, 185);
    ctx.drawImage(canvas, 200, 240, 400, 400);
    ctx.fillStyle = "#1A1A1A"; ctx.font = "16px sans-serif";
    ctx.fillText("Scannez avec l'appareil photo de votre téléphone", 400, 720);
    const a = document.createElement("a");
    a.download = fileName; a.href = out.toDataURL("image/png"); a.click();
  };
  return (
    <div className="bg-card border border-border p-5 flex gap-5 items-start">
      <div ref={ref} className="bg-white p-2 shrink-0"><QRCodeCanvas value={url} size={96} fgColor="#1A1A1A" /></div>
      <div className="flex-1 min-w-0">
        <div className="display text-lg">{title}</div>
        <p className="text-xs text-foreground/60 mb-2">{desc}</p>
        <code className="block text-xs text-foreground/50 truncate mb-3">{url}</code>
        <div className="flex flex-wrap gap-2">
          <button onClick={copy} className="text-xs uppercase tracking-widest px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Copy className="w-3 h-3" /> Copier le lien</button>
          <button onClick={download} className="text-xs uppercase tracking-widest px-3 py-1.5 border border-foreground/20 flex items-center gap-1"><QrCode className="w-3 h-3" /> QR à imprimer</button>
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs uppercase tracking-widest px-3 py-1.5 border border-foreground/20 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Voir</a>
        </div>
      </div>
    </div>
  );
}

export default function Gallery() {
  const { wedding, refresh } = useWedding();
  const [photos, setPhotos] = useState<any[]>([]);
  const [tab, setTab] = useState<typeof TABS[number]["k"]>("pending");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [tp, setTp] = useState<any>({});
  const [saving, setSaving] = useState(false);

  async function load() {
    if (!wedding) return;
    const { data } = await supabase.from("gallery_photos").select("*").eq("wedding_id", wedding.id).order("uploaded_at", { ascending: false });
    setPhotos(data || []);
  }
  useEffect(() => {
    load();
    if (wedding) setTp({
      table_page_enabled: !!wedding.table_page_enabled,
      table_page_photo_url: wedding.table_page_photo_url || "",
      table_page_message: wedding.table_page_message || "",
      table_page_button_label: wedding.table_page_button_label || "",
      table_page_button_url: wedding.table_page_button_url || "",
      table_page_footer_text: wedding.table_page_footer_text || "",
      souvenirs_public: !!wedding.souvenirs_public,
    });
  }, [wedding?.id]);

  if (!wedding) return null;

  const origin = window.location.origin;
  const uploadUrl = `${origin}/${wedding.slug}/photos`;
  const tableUrl = `${origin}/${wedding.slug}/table`;
  const urlOf = (p: any) => supabase.storage.from("gallery").getPublicUrl(p.storage_path).data.publicUrl;

  const match = (p: any, k: string) => k === "pending" ? !p.is_approved : k === "approved" ? p.is_approved : k === "couple" ? p.has_couple : true;
  const filtered = photos.filter(p => match(p, tab));

  async function saveTp(patch?: any) {
    const next = { ...tp, ...(patch || {}) };
    setTp(next); setSaving(true);
    const url = (next.table_page_button_url || "").trim();
    if (url && !/^https?:\/\//i.test(url)) { setSaving(false); toast.error("Le lien doit commencer par https://"); return; }
    const { error } = await supabase.from("weddings").update({ ...next, table_page_photo_url: next.table_page_photo_url || null }).eq("id", wedding.id);
    setSaving(false);
    if (error) toast.error("Enregistrement impossible"); else { toast.success("Enregistré"); refresh(); }
  }

  function toggle(id: string) { const s = new Set(selected); s.has(id) ? s.delete(id) : s.add(id); setSelected(s); }
  async function bulkUpdate(updates: any) {
    if (!selected.size) return;
    await supabase.from("gallery_photos").update(updates).in("id", Array.from(selected));
    setSelected(new Set()); load();
  }
  async function removeOne(p: any) {
    if (!confirm("Supprimer ce souvenir ?")) return;
    await supabase.storage.from("gallery").remove([p.storage_path]);
    await supabase.from("gallery_photos").delete().eq("id", p.id);
    load();
  }
  async function setOne(id: string, updates: any) { await supabase.from("gallery_photos").update(updates).eq("id", id); load(); }

  async function downloadOne(p: any) {
    try {
      const blob = await (await fetch(urlOf(p))).blob();
      const name = p.storage_path.split("/").pop() || "souvenir";
      const file = new File([blob], name, { type: blob.type });
      const nav: any = navigator;
      if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file] }); return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    } catch { toast.error("Téléchargement impossible"); }
  }
  async function downloadSelected() {
    for (const id of selected) { const p = photos.find(x => x.id === id); if (p) await downloadOne(p); }
  }

  async function analyzeAll() {
    const toAnalyze = photos.filter(p => !p.ai_analyzed && p.media_type === "photo");
    if (!toAnalyze.length) { toast.info("Rien à analyser"); return; }
    setAnalyzing(true); setProgress(0);
    let i = 0;
    for (const p of toAnalyze) {
      try {
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-photo`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photo_id: p.id }),
        });
      } catch {}
      i++; setProgress(Math.round((i / toAnalyze.length) * 100));
    }
    setAnalyzing(false); load(); toast.success("Analyse terminée");
  }

  const input = "w-full border border-border bg-background px-3 py-2 text-sm";

  return (
    <DashboardLayout title="Galerie & souvenirs">
      {/* Partage */}
      <section className="mb-8">
        <h2 className="text-xs uppercase tracking-widest text-foreground/60 mb-3">Liens à partager</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <ShareCard wedding={wedding} title="Dons & souvenirs" desc="Dons en haut, photos (3 max), vidéo de 10 s ou note vocale en dessous, sur une seule page."
            url={uploadUrl} fileName={`qr-souvenirs-${wedding.slug}.png`} framedTitle="Partagez vos souvenirs !" />
          <ShareCard wedding={wedding} title="QR code des tables" desc="Ouvre la même page : votre photo, votre cagnotte, puis le formulaire de souvenirs."
            url={tableUrl} fileName={`qr-table-${wedding.slug}.png`} framedTitle="Bienvenue à notre table" />
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!tp.souvenirs_public} onChange={e => saveTp({ souvenirs_public: e.target.checked })} />
          Afficher mes souvenirs publics dans l'espace Souvenirs
          {tp.souvenirs_public && <a href={`/souvenirs/${wedding.slug}`} target="_blank" className="text-gold-dark underline text-xs">voir</a>}
        </label>
      </section>

      {/* Page à table */}
      <section className="mb-10 bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="display text-xl">Page « à table » & cagnotte</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!tp.table_page_enabled} onChange={e => setTp({ ...tp, table_page_enabled: e.target.checked })} />
            Afficher le texte et le bouton
          </label>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <ImageUploadField label="Photo en haut de la page" hint="Par défaut : votre photo de couple" weddingId={wedding.id} slot="table-page"
            value={tp.table_page_photo_url} onChange={(u) => setTp({ ...tp, table_page_photo_url: u || "" })} />
          <div className="space-y-3">
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60">Votre petit mot</label>
              <textarea rows={3} maxLength={400} className={input} value={tp.table_page_message} placeholder="Merci d'être là pour partager ce jour avec nous…"
                onChange={e => setTp({ ...tp, table_page_message: e.target.value })} />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60">Texte du bouton</label>
              <input maxLength={40} className={input} value={tp.table_page_button_label} placeholder="Participer à notre cagnotte"
                onChange={e => setTp({ ...tp, table_page_button_label: e.target.value })} />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60">Lien de paiement ou de dons</label>
              <input className={input} value={tp.table_page_button_url} placeholder="https://revolut.me/…  ou Lydia, PayPal, Leetchi…"
                onChange={e => setTp({ ...tp, table_page_button_url: e.target.value })} />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-foreground/60">Phrase pour les souvenirs (bas de page)</label>
              <input maxLength={160} className={input} value={tp.table_page_footer_text} placeholder="Partagez vos plus beaux moments avec nous…"
                onChange={e => setTp({ ...tp, table_page_footer_text: e.target.value })} />
            </div>
            <button onClick={() => saveTp()} disabled={saving} className="text-xs uppercase tracking-widest px-4 py-2 bg-soft-black text-ivory disabled:opacity-50">
              {saving ? "…" : "Enregistrer"}
            </button>
          </div>
        </div>
      </section>

      {/* Tri */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-1 border-b border-border overflow-x-auto">
          {TABS.map(t => (
            <button key={t.k} onClick={() => setTab(t.k)}
              className={`px-4 py-2 text-sm border-b-2 -mb-px whitespace-nowrap ${tab === t.k ? "border-gold-dark font-medium" : "border-transparent text-foreground/60"}`}>
              {t.label} <span className="text-xs text-foreground/40">({photos.filter(p => match(p, t.k)).length})</span>
            </button>
          ))}
        </div>
        <button onClick={analyzeAll} disabled={analyzing} className="text-xs uppercase tracking-widest px-4 py-2 border border-foreground/20 disabled:opacity-50 flex items-center gap-2">
          {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {analyzing ? `${progress}%` : "Repérer les mariés (IA)"}
        </button>
      </div>

      {selected.size > 0 && (
        <div className="sticky top-2 z-10 bg-card border border-gold-dark/40 p-3 mb-4 flex flex-wrap items-center justify-between gap-2 shadow">
          <span className="text-sm">{selected.size} sélectionné{selected.size > 1 ? "s" : ""}</span>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => bulkUpdate({ is_approved: true })} className="text-xs px-3 py-1.5 bg-soft-black text-ivory">Rendre public</button>
            <button onClick={() => bulkUpdate({ is_approved: false })} className="text-xs px-3 py-1.5 border border-foreground/20">Rendre privé</button>
            <button onClick={downloadSelected} className="text-xs px-3 py-1.5 border border-foreground/20">Enregistrer</button>
            <button onClick={() => setSelected(new Set())} className="text-xs px-3 py-1.5 text-foreground/60">Annuler</button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-foreground/40 text-sm">Aucun souvenir ici pour l'instant</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map(p => {
            const url = urlOf(p);
            const isSel = selected.has(p.id);
            return (
              <div key={p.id} className={`bg-card border ${isSel ? "border-gold-dark ring-1 ring-gold-dark" : "border-border"} overflow-hidden relative`}>
                <div onClick={() => toggle(p.id)} className="cursor-pointer aspect-square bg-foreground/5 relative">
                  {p.media_type === "video" ? (
                    <><video src={url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                      <VideoIcon className="absolute top-2 right-2 w-4 h-4 text-ivory drop-shadow" /></>
                  ) : p.media_type === "audio" ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-2" onClick={e => e.stopPropagation()}>
                      <Mic className="w-8 h-8 text-gold-dark" strokeWidth={1} />
                      <audio src={url} controls className="w-full" />
                    </div>
                  ) : (
                    <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
                  )}
                  {isSel && <div className="absolute top-2 left-2 bg-gold-dark text-soft-black w-6 h-6 rounded-full flex items-center justify-center"><Check className="w-3.5 h-3.5" /></div>}
                  {p.is_approved && <span className="absolute bottom-2 left-2 text-[10px] bg-soft-black/80 text-ivory px-1.5 py-0.5 flex items-center gap-1"><Globe className="w-2.5 h-2.5" /> Public</span>}
                </div>
                <div className="p-2 text-xs">
                  <div className="text-foreground/70 truncate">{p.uploader_name || "Invité"}</div>
                  {p.caption && <div className="text-foreground/50 truncate italic">{p.caption}</div>}
                  <div className="flex justify-between mt-2">
                    <button title={p.is_approved ? "Rendre privé" : "Rendre public"} onClick={() => setOne(p.id, { is_approved: !p.is_approved })} className="text-foreground/60 hover:text-foreground">
                      {p.is_approved ? <EyeOff className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                    </button>
                    <button title="Enregistrer sur mon téléphone" onClick={() => downloadOne(p)} className="text-foreground/60 hover:text-foreground"><Download className="w-4 h-4" /></button>
                    <button title="Supprimer" onClick={() => removeOne(p)} className="text-foreground/60 hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
