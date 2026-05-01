import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Mail } from "lucide-react";
import { toast } from "sonner";

const STYLES = [
  { id: "kraft",        name: "Kraft naturel",     bg: "#C8A87A", flap: "#B59565", accent: "#5C4732" },
  { id: "ivory-gold",   name: "Ivoire & Or",       bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E" },
  { id: "slate-silver", name: "Ardoise & Argent",  bg: "#5C6B6B", flap: "#4A5A5A", accent: "#C0C0C0" },
  { id: "floral",       name: "Floral aquarelle",  bg: "#F5E1D8", flap: "#E8C4C0", accent: "#C97D60" },
  { id: "noir",         name: "Noir Élégant",      bg: "#1A1A1A", flap: "#2C2C2C", accent: "#D4AF37" },
  { id: "emerald",      name: "Vert Émeraude",     bg: "#0F5132", flap: "#0A3D24", accent: "#D4AF37" },
  { id: "sage",         name: "Vert Sauge",        bg: "#A8B5A0", flap: "#8E9C85", accent: "#3F4F38" },
  { id: "forest",       name: "Vert Forêt",        bg: "#1F3A2E", flap: "#162A21", accent: "#C9B27C" },
  { id: "ruby",         name: "Rouge Rubis",       bg: "#8B1E2E", flap: "#6E1623", accent: "#E8C77B" },
  { id: "bordeaux",     name: "Bordeaux",          bg: "#5C1A2B", flap: "#42121F", accent: "#D4AF37" },
  { id: "blush",        name: "Rose Poudré",       bg: "#E8C4C8", flap: "#D9A8AE", accent: "#8B3A4E" },
  { id: "marine",       name: "Bleu Marine",       bg: "#1B2A4E", flap: "#121F3B", accent: "#D4AF37" },
];

const FORMATS = [
  { id: "landscape", name: "Paysage classique", w: 320, h: 224 },
  { id: "portrait",  name: "Portrait",          w: 240, h: 320 },
  { id: "square",    name: "Carré",             w: 280, h: 280 },
  { id: "long",      name: "Long",              w: 360, h: 180 },
];

export default function Envelope() {
  const { wedding } = useWedding();
  const [env, setEnv] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [styleId, setStyleId] = useState("ivory-gold");
  const [formatId, setFormatId] = useState("landscape");
  const [custom, setCustom] = useState({ bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E" });
  const [useCustom, setUseCustom] = useState(false);

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("envelope_invites").select("*").eq("wedding_id", wedding.id).maybeSingle();
    if (data) {
      setEnv(data);
      setMessage(data.message || "");
      // style may now be 'custom:bg|flap|accent|format'
      if (data.style?.startsWith("custom:")) {
        const [, payload] = data.style.split("custom:");
        const [bg, flap, accent, fmt] = payload.split("|");
        setUseCustom(true);
        setCustom({ bg, flap, accent });
        if (fmt) setFormatId(fmt);
      } else {
        const [s, fmt] = (data.style || "ivory-gold").split("@");
        setStyleId(s);
        if (fmt) setFormatId(fmt);
      }
    }
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;
  const baseStyle = useCustom ? { id: "custom", name: "Personnalisé", ...custom } : STYLES.find(s => s.id === styleId)!;
  const style = baseStyle;
  const format = FORMATS.find(f => f.id === formatId)!;

  const save = async () => {
    const styleStr = useCustom
      ? `custom:${custom.bg}|${custom.flap}|${custom.accent}|${formatId}`
      : `${styleId}@${formatId}`;
    const payload = { wedding_id: wedding.id, style: styleStr, message };
    const res = env?.id
      ? await supabase.from("envelope_invites").update(payload).eq("id", env.id)
      : await supabase.from("envelope_invites").insert(payload).select().single();
    if (res.error) toast.error(res.error.message); else { toast.success("Enveloppe enregistrée"); load(); }
  };
  const link = env ? `${window.location.origin}/invite/${env.token}` : "";

  return (
    <DashboardLayout title="Enveloppe digitale">
      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <h3 className="display text-lg mb-3">Choisissez votre style</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
            {STYLES.map(s => (
              <button
                key={s.id}
                onClick={() => { setStyleId(s.id); setUseCustom(false); }}
                className={`p-3 border-2 transition-all ${!useCustom && styleId === s.id ? "border-gold-dark scale-[1.02]" : "border-transparent"}`}
                style={{ backgroundColor: s.bg }}
              >
                <div className="aspect-[3/2] flex items-center justify-center text-center" style={{ borderColor: s.accent, color: s.accent }}>
                  <span className="text-xs font-medium">{s.name}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Custom color picker */}
          <div className={`p-4 mb-6 border-2 ${useCustom ? "border-gold-dark" : "border-border"}`}>
            <label className="flex items-center gap-2 mb-3 cursor-pointer">
              <input type="checkbox" checked={useCustom} onChange={e => setUseCustom(e.target.checked)} />
              <span className="text-sm font-medium">Couleurs personnalisées</span>
            </label>
            {useCustom && (
              <div className="grid grid-cols-3 gap-3">
                <label className="text-xs">
                  Fond
                  <input type="color" value={custom.bg} onChange={e => setCustom({ ...custom, bg: e.target.value })} className="block w-full h-10 mt-1 cursor-pointer" />
                </label>
                <label className="text-xs">
                  Rabat
                  <input type="color" value={custom.flap} onChange={e => setCustom({ ...custom, flap: e.target.value })} className="block w-full h-10 mt-1 cursor-pointer" />
                </label>
                <label className="text-xs">
                  Accent / sceau
                  <input type="color" value={custom.accent} onChange={e => setCustom({ ...custom, accent: e.target.value })} className="block w-full h-10 mt-1 cursor-pointer" />
                </label>
              </div>
            )}
          </div>

          <h3 className="display text-lg mb-3">Format de l'enveloppe</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
            {FORMATS.map(f => (
              <button key={f.id} onClick={() => setFormatId(f.id)}
                className={`p-3 border-2 text-xs ${formatId === f.id ? "border-gold-dark bg-secondary/30" : "border-border"}`}>
                <div className="mx-auto mb-2 bg-foreground/10" style={{ width: 40, height: 40 * (f.h / f.w) }} />
                {f.name}
              </button>
            ))}
          </div>

          <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Message du faire-part…" rows={5} className="w-full bg-card border border-border py-2 px-3 mb-3" />
          <button onClick={save} className="px-6 py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>

          {env && (
            <div className="mt-6 p-4 bg-card border border-border">
              <div className="text-xs uppercase tracking-widest text-foreground/60 mb-2">Lien partageable</div>
              <div className="flex gap-2">
                <input readOnly value={link} className="flex-1 bg-secondary/40 border border-border py-2 px-3 text-sm" />
                <button onClick={() => { navigator.clipboard.writeText(link); toast.success("Copié"); }} className="px-3 bg-soft-black text-ivory"><Copy className="w-4 h-4" /></button>
                <a href={`mailto:?subject=Notre invitation&body=${encodeURIComponent(link)}`} className="px-3 bg-gradient-gold text-soft-black flex items-center"><Mail className="w-4 h-4" /></a>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="text-xs uppercase tracking-widest text-foreground/60 mb-4">Aperçu — cliquez sur le sceau pour ouvrir</div>
            <div
              className="relative mx-auto perspective-1000 select-none"
              style={{ width: Math.min(format.w, 320), height: Math.min(format.w, 320) * (format.h / format.w) }}
            >
              {/* Envelope body */}
              <div className="absolute inset-0 shadow-elegant overflow-hidden" style={{ backgroundColor: style.bg, border: `1px solid ${style.accent}55` }}>
                <div className="absolute inset-0 opacity-15" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${style.accent}22 0 1px, transparent 1px 8px)` }} />
                {/* Letter inside */}
                <div className={`absolute inset-3 p-4 text-center transition-all duration-700 flex flex-col items-center justify-center ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`} style={{ backgroundColor: "#fff", color: style.accent }}>
                  <div className="absolute inset-2 border" style={{ borderColor: style.accent + "55" }} />
                  <div className="relative text-[10px] uppercase tracking-widest mb-2">Save the Date</div>
                  <div className="relative display text-xl">{wedding.partner1_name}</div>
                  <div className="relative italiana text-sm">&</div>
                  <div className="relative display text-xl mb-2">{wedding.partner2_name}</div>
                  <div className="relative w-10 h-px my-1" style={{ backgroundColor: style.accent }} />
                  <div className="relative text-[10px] tracking-widest">{wedding.wedding_date}</div>
                </div>
              </div>
              {/* Flap */}
              <div className="absolute inset-x-0 top-0 h-[55%] origin-top transition-transform duration-1000"
                style={{ backgroundColor: style.flap, clipPath: "polygon(0 0, 100% 0, 50% 100%)", transform: open ? "rotateX(-180deg)" : "rotateX(0)", zIndex: open ? 0 : 2 }} />
              {/* Wax seal — clickable */}
              {!open && (
                <button onClick={() => setOpen(true)}
                  className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 z-10 transition-transform hover:scale-110 cursor-pointer"
                  style={{ filter: `drop-shadow(0 4px 8px ${style.accent}88)` }}>
                  <div className="relative w-16 h-16 rounded-full flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 35% 35%, ${style.accent}ee, ${style.accent})`,
                      boxShadow: `inset -3px -3px 8px rgba(0,0,0,0.4), inset 3px 3px 8px rgba(255,255,255,0.15)`,
                    }}>
                    <div className="italiana text-lg tracking-tight" style={{ color: "#F5E6C8", textShadow: "1px 1px 2px rgba(0,0,0,0.5)" }}>
                      {(wedding.partner1_name||"?")[0]}<span style={{ opacity: 0.7, margin: "0 1px" }}>&</span>{(wedding.partner2_name||"?")[0]}
                    </div>
                  </div>
                </button>
              )}
              {open && (
                <button onClick={() => setOpen(false)} className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-widest text-foreground/60 hover:text-foreground">↻ Refermer</button>
              )}
            </div>
            <div className="mt-10 text-xs text-foreground/60">Cliquez sur le sceau cire avec vos initiales</div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
