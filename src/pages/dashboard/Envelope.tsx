import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Mail } from "lucide-react";
import { toast } from "sonner";

const STYLES = [
  { id: "kraft", name: "Kraft naturel", bg: "#C8A87A", flap: "#B59565", accent: "#5C4732" },
  { id: "ivory-gold", name: "Ivoire & Or", bg: "#F5F1E8", flap: "#E8DFC7", accent: "#C9A96E" },
  { id: "slate-silver", name: "Ardoise & Argent", bg: "#5C6B6B", flap: "#4A5A5A", accent: "#C0C0C0" },
  { id: "floral", name: "Floral aquarelle", bg: "#F5E1D8", flap: "#E8C4C0", accent: "#C97D60" },
  { id: "noir", name: "Noir Élégant", bg: "#1A1A1A", flap: "#2C2C2C", accent: "#D4AF37" },
];

export default function Envelope() {
  const { wedding } = useWedding();
  const [env, setEnv] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [styleId, setStyleId] = useState("ivory-gold");

  const load = async () => {
    if (!wedding) return;
    const { data } = await supabase.from("envelope_invites").select("*").eq("wedding_id", wedding.id).maybeSingle();
    if (data) { setEnv(data); setMessage(data.message || ""); setStyleId(data.style); }
  };
  useEffect(() => { load(); }, [wedding]);

  if (!wedding) return null;
  const style = STYLES.find(s => s.id === styleId)!;

  const save = async () => {
    const payload = { wedding_id: wedding.id, style: styleId, message };
    const res = env?.id ? await supabase.from("envelope_invites").update(payload).eq("id", env.id) : await supabase.from("envelope_invites").insert(payload).select().single();
    if (res.error) toast.error(res.error.message); else { toast.success("Enveloppe enregistrée"); load(); }
  };
  const link = env ? `${window.location.origin}/invite/${env.token}` : "";

  return (
    <DashboardLayout title="Enveloppe digitale">
      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <h3 className="display text-lg mb-3">Choisissez votre style</h3>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {STYLES.map(s => (
              <button key={s.id} onClick={() => setStyleId(s.id)} className={`p-4 border-2 ${styleId === s.id ? "border-gold-dark" : "border-transparent"}`} style={{ backgroundColor: s.bg }}>
                <div className="aspect-[3/2] flex items-center justify-center" style={{ borderColor: s.accent, color: s.accent }}>
                  <span className="text-xs font-medium">{s.name}</span>
                </div>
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
            <div className="text-xs uppercase tracking-widest text-foreground/60 mb-4">Aperçu — survolez l'enveloppe</div>
            <div className="relative w-80 h-56 mx-auto perspective-1000 cursor-pointer group" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onClick={() => setOpen(!open)}>
              {/* Envelope body */}
              <div className="absolute inset-0 shadow-elegant" style={{ backgroundColor: style.bg }}>
                {/* Letter inside */}
                <div className={`absolute inset-3 p-4 text-center transition-all duration-700 ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-50"}`} style={{ backgroundColor: "#fff", color: style.accent }}>
                  <div className="text-[10px] uppercase tracking-widest mb-2">Save the Date</div>
                  <div className="display text-xl">{wedding.partner1_name}</div>
                  <div className="italiana text-sm">&</div>
                  <div className="display text-xl mb-2">{wedding.partner2_name}</div>
                  <div className="text-[10px] tracking-widest">{wedding.wedding_date}</div>
                </div>
              </div>
              {/* Flap */}
              <div className={`envelope-flap absolute inset-x-0 top-0 h-1/2 ${open ? "open" : ""}`}
                style={{ backgroundColor: style.flap, clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
            </div>
            <div className="mt-6 text-xs text-foreground/60">Cliquez pour voir l'animation</div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
