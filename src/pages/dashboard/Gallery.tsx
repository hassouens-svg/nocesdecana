import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { QRCodeCanvas } from "qrcode.react";
import { Loader2, Sparkles, Check, X, Trash2, Download, QrCode, Heart, Eye } from "lucide-react";
import { toast } from "sonner";

const TABS = [
  { k: "pending", label: "En attente" },
  { k: "approved", label: "Galerie approuvée" },
  { k: "couple", label: "Avec les mariés" },
  { k: "all", label: "Toutes" },
] as const;

export default function Gallery() {
  const { wedding } = useWedding();
  const [photos, setPhotos] = useState<any[]>([]);
  const [tab, setTab] = useState<typeof TABS[number]["k"]>("pending");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showQr, setShowQr] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const qrRef = useRef<HTMLDivElement>(null);

  async function load() {
    if (!wedding) return;
    const { data } = await supabase.from("gallery_photos").select("*").eq("wedding_id", wedding.id).order("uploaded_at", { ascending: false });
    setPhotos(data || []);
  }
  useEffect(() => { load(); }, [wedding?.id]);

  if (!wedding) return null;

  const photoUrl = `${window.location.origin}/${wedding.slug}/photos`;
  const filtered = photos.filter(p => {
    if (tab === "pending") return !p.is_approved;
    if (tab === "approved") return p.is_approved;
    if (tab === "couple") return p.has_couple;
    return true;
  });

  function toggle(id: string) {
    const s = new Set(selected); s.has(id) ? s.delete(id) : s.add(id); setSelected(s);
  }

  async function bulkUpdate(updates: any) {
    if (selected.size === 0) return;
    await supabase.from("gallery_photos").update(updates).in("id", Array.from(selected));
    setSelected(new Set()); load();
  }
  async function approveAll() {
    await supabase.from("gallery_photos").update({ is_approved: true }).eq("wedding_id", wedding.id).eq("is_approved", false);
    load(); toast.success("Toutes les photos approuvées");
  }
  async function removeOne(id: string) {
    const p = photos.find(x => x.id === id);
    if (p) await supabase.storage.from("gallery").remove([p.storage_path]);
    await supabase.from("gallery_photos").delete().eq("id", id);
    load();
  }
  async function setOne(id: string, updates: any) {
    await supabase.from("gallery_photos").update(updates).eq("id", id); load();
  }

  async function analyzeAll() {
    const toAnalyze = photos.filter(p => !p.ai_analyzed);
    if (toAnalyze.length === 0) { toast.info("Toutes les photos ont déjà été analysées"); return; }
    setAnalyzing(true); setProgress(0);
    let i = 0;
    // batches of 10 (we just sequentially fire — edge fn handles each)
    for (const p of toAnalyze) {
      try {
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-photo`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photo_id: p.id }),
        });
      } catch {}
      i++; setProgress(Math.round((i / toAnalyze.length) * 100));
    }
    setAnalyzing(false); load();
    toast.success("Analyse terminée");
  }

  function downloadQr() {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `qr-photos-${wedding.slug}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function downloadFramedQr() {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = 800; out.height = 1000;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#FAF7F2"; ctx.fillRect(0, 0, 800, 1000);
    ctx.strokeStyle = "#C9A96E"; ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, 720, 920);
    ctx.fillStyle = "#1A1A1A"; ctx.textAlign = "center";
    ctx.font = "italic 44px serif"; ctx.fillText("Partagez vos photos !", 400, 140);
    ctx.font = "16px sans-serif"; ctx.fillStyle = "#666";
    ctx.fillText(`${wedding.partner1_name} & ${wedding.partner2_name}`, 400, 180);
    ctx.drawImage(canvas, 200, 240, 400, 400);
    ctx.fillStyle = "#1A1A1A"; ctx.font = "14px sans-serif";
    ctx.fillText("Scannez ce code pour ajouter vos souvenirs", 400, 720);
    ctx.font = "12px monospace"; ctx.fillStyle = "#999";
    ctx.fillText(photoUrl, 400, 760);
    const link = document.createElement("a");
    link.download = `qr-photos-cadre-${wedding.slug}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }

  return (
    <DashboardLayout title="Galerie photo">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex gap-1 border-b border-border w-full md:w-auto">
          {TABS.map(t => (
            <button key={t.k} onClick={() => setTab(t.k)}
              className={`px-4 py-2 text-sm border-b-2 -mb-px ${tab === t.k ? "border-gold-dark text-foreground font-medium" : "border-transparent text-foreground/60 hover:text-foreground"}`}>
              {t.label}
              <span className="ml-1 text-xs text-foreground/40">({photos.filter(p => t.k === "pending" ? !p.is_approved : t.k === "approved" ? p.is_approved : t.k === "couple" ? p.has_couple : true).length})</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={analyzeAll} disabled={analyzing} className="text-xs uppercase tracking-widest px-4 py-2 bg-gradient-gold text-soft-black hover:opacity-90 disabled:opacity-50 flex items-center gap-2">
            {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {analyzing ? `Analyse… ${progress}%` : "Analyser avec l'IA"}
          </button>
          <button onClick={() => setShowQr(!showQr)} className="text-xs uppercase tracking-widest px-4 py-2 border border-foreground/20 hover:border-gold-dark flex items-center gap-2">
            <QrCode className="w-3.5 h-3.5" /> QR Code
          </button>
        </div>
      </div>

      {showQr && (
        <div className="bg-card border border-border p-6 mb-6 flex flex-col md:flex-row items-center gap-6">
          <div ref={qrRef} className="bg-white p-4">
            <QRCodeCanvas value={photoUrl} size={200} fgColor="#1A1A1A" />
          </div>
          <div className="flex-1">
            <div className="display text-xl mb-2">QR Code de la galerie</div>
            <p className="text-sm text-foreground/60 mb-3">Imprimez et placez ce code sur les tables le jour J. Vos invités scannent et envoient leurs photos directement.</p>
            <code className="text-xs text-foreground/50 break-all">{photoUrl}</code>
            <div className="flex gap-2 mt-4">
              <button onClick={downloadQr} className="text-xs uppercase tracking-widest px-3 py-1.5 bg-soft-black text-ivory flex items-center gap-1"><Download className="w-3 h-3" /> PNG simple</button>
              <button onClick={downloadFramedQr} className="text-xs uppercase tracking-widest px-3 py-1.5 border border-foreground/20 flex items-center gap-1"><Download className="w-3 h-3" /> Avec cadre</button>
            </div>
          </div>
        </div>
      )}

      {selected.size > 0 && (
        <div className="bg-gradient-gold/30 border border-gold-dark/30 p-3 mb-4 flex items-center justify-between">
          <span className="text-sm">{selected.size} sélectionnée{selected.size > 1 ? "s" : ""}</span>
          <div className="flex gap-2">
            <button onClick={() => bulkUpdate({ is_approved: true })} className="text-xs px-3 py-1.5 bg-emerald-600 text-white">Approuver</button>
            <button onClick={() => bulkUpdate({ is_approved: false })} className="text-xs px-3 py-1.5 bg-amber-600 text-white">Refuser</button>
            <button onClick={() => setSelected(new Set())} className="text-xs px-3 py-1.5 border border-foreground/20">Annuler</button>
          </div>
        </div>
      )}

      {tab === "pending" && (
        <div className="mb-3">
          <button onClick={approveAll} className="text-xs underline text-foreground/60 hover:text-foreground">Tout approuver</button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-foreground/40 text-sm">Aucune photo à afficher</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {filtered.map(p => {
            const url = supabase.storage.from("gallery").getPublicUrl(p.storage_path).data.publicUrl;
            const isSel = selected.has(p.id);
            return (
              <div key={p.id} className={`bg-card border ${isSel ? "border-gold-dark" : "border-border"} overflow-hidden group relative`}>
                <div onClick={() => toggle(p.id)} className="cursor-pointer">
                  <img src={url} alt="" className="w-full h-44 object-cover" />
                </div>
                {isSel && <div className="absolute top-2 left-2 bg-gold-dark text-soft-black w-6 h-6 rounded-full flex items-center justify-center"><Check className="w-3.5 h-3.5" /></div>}
                <div className="p-2 text-xs">
                  <div className="text-foreground/70 truncate">{p.uploader_name || "Anonyme"}</div>
                  <div className="flex items-center gap-1 mt-1">
                    {p.ai_analyzed ? (
                      p.has_couple ? (
                        <span className="text-[10px] bg-emerald-600/10 text-emerald-700 px-1.5 py-0.5 rounded flex items-center gap-1" title={p.ai_description || ""}>
                          <Heart className="w-2.5 h-2.5" /> Mariés ({p.ai_confidence === "high" ? "Haute" : p.ai_confidence === "medium" ? "Moyenne" : "Faible"})
                        </span>
                      ) : (
                        <span className="text-[10px] bg-foreground/5 text-foreground/50 px-1.5 py-0.5 rounded">Sans mariés</span>
                      )
                    ) : <span className="text-[10px] bg-foreground/5 text-foreground/50 px-1.5 py-0.5 rounded">À analyser</span>}
                  </div>
                  <div className="flex justify-between mt-2">
                    <button onClick={() => setOne(p.id, { is_approved: !p.is_approved })} className="text-foreground/60 hover:text-emerald-600">
                      {p.is_approved ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                    </button>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="text-foreground/60 hover:text-foreground"><Eye className="w-3.5 h-3.5" /></a>
                    <button onClick={() => removeOne(p.id)} className="text-foreground/60 hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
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
