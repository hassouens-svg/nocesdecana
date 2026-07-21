import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Check, X, Mail, Phone, Globe, MapPin, ExternalLink, Copy } from "lucide-react";

type Sub = {
  id: string; name: string; company_name: string | null; service_type: string | null;
  contact_email: string | null; contact_phone: string | null; website: string | null;
  description: string | null; city: string | null;
  photos: string[]; videos: string[]; youtube_url: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null; approved_vendor_id: string | null;
  created_at: string;
};

export default function AdminVendorSubmissions() {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [detail, setDetail] = useState<Sub | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("vendor_submissions").select("*").order("created_at", { ascending: false });
    setSubs((data as any[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const publicLink = `${window.location.origin}/prestataires/inscription`;
  const filtered = subs.filter(s => s.status === tab);
  const counts = {
    pending: subs.filter(s => s.status === "pending").length,
    approved: subs.filter(s => s.status === "approved").length,
    rejected: subs.filter(s => s.status === "rejected").length,
  };

  async function approve(s: Sub) {
    // Create real vendor entry (platform-wide, wedding_id = null)
    const { data: v, error: vErr } = await supabase.from("vendors").insert({
      wedding_id: null,
      name: s.name,
      company_name: s.company_name,
      service_type: s.service_type,
      contact_email: s.contact_email,
      contact_phone: s.contact_phone,
      website: s.website,
      description: s.description,
      photos: s.photos || [],
      videos: s.videos || [],
      youtube_url: s.youtube_url,
    } as any).select().single();
    if (vErr) { toast.error(vErr.message); return; }
    const { error } = await supabase.from("vendor_submissions").update({
      status: "approved", approved_vendor_id: v.id,
    }).eq("id", s.id);
    if (error) toast.error(error.message);
    else { toast.success(`${s.company_name || s.name} approuvé·e et publié·e`); setDetail(null); load(); }
  }

  async function reject(s: Sub, note?: string) {
    const { error } = await supabase.from("vendor_submissions").update({
      status: "rejected", admin_note: note || null,
    }).eq("id", s.id);
    if (error) toast.error(error.message);
    else { toast.success("Refusé"); setDetail(null); load(); }
  }

  async function remove(s: Sub) {
    if (!confirm("Supprimer définitivement cette candidature ?")) return;
    const { error } = await supabase.from("vendor_submissions").delete().eq("id", s.id);
    if (error) toast.error(error.message); else { setDetail(null); load(); }
  }

  return (
    <AdminLayout title="Candidatures prestataires">
      {/* Public link */}
      <div className="bg-white border border-slate-200 rounded p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Lien public à partager</div>
          <code className="text-sm text-slate-800 break-all">{publicLink}</code>
        </div>
        <button
          onClick={() => { navigator.clipboard.writeText(publicLink); toast.success("Lien copié"); }}
          className="text-xs uppercase tracking-wide px-3 py-2 bg-slate-900 text-white rounded flex items-center gap-1">
          <Copy className="w-3 h-3" /> Copier
        </button>
        <a href={publicLink} target="_blank" rel="noopener noreferrer"
          className="text-xs uppercase tracking-wide px-3 py-2 border border-slate-300 rounded flex items-center gap-1 hover:bg-slate-50">
          <ExternalLink className="w-3 h-3" /> Ouvrir
        </a>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 mb-6">
        {([
          { k: "pending", label: "En attente" },
          { k: "approved", label: "Approuvés" },
          { k: "rejected", label: "Refusés" },
        ] as const).map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`px-4 py-2 text-sm -mb-px border-b-2 ${tab === t.k ? "border-slate-900 text-slate-900 font-medium" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {t.label} <span className="text-xs text-slate-400">({counts[t.k]})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
      ) : filtered.length === 0 ? (
        <div className="text-center text-slate-400 py-12 text-sm">Aucune candidature</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(s => (
            <button key={s.id} onClick={() => setDetail(s)}
              className="text-left bg-white border border-slate-200 rounded hover:shadow overflow-hidden">
              {s.photos?.[0] && <img src={s.photos[0]} alt="" className="w-full h-40 object-cover" />}
              <div className="p-4">
                <div className="font-semibold text-slate-900">{s.company_name || s.name}</div>
                <div className="text-xs uppercase tracking-wide text-slate-500">{s.service_type}</div>
                {s.city && <div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> {s.city}</div>}
                <div className="text-xs text-slate-400 mt-2">Reçu le {new Date(s.created_at).toLocaleDateString("fr-FR")}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500">{detail.service_type}</div>
                <h2 className="text-xl font-semibold">{detail.company_name || detail.name}</h2>
              </div>
              <button onClick={() => setDetail(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div><span className="text-slate-500">Contact :</span> {detail.name}</div>
                {detail.city && <div className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" /> {detail.city}</div>}
                {detail.contact_email && <div className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> <a href={`mailto:${detail.contact_email}`} className="text-blue-600 hover:underline">{detail.contact_email}</a></div>}
                {detail.contact_phone && <div className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" /> {detail.contact_phone}</div>}
                {detail.website && <div className="flex items-center gap-1 md:col-span-2"><Globe className="w-3 h-3 text-slate-400" /> <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all">{detail.website}</a></div>}
              </div>

              {detail.description && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Présentation</div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{detail.description}</p>
                </div>
              )}

              {detail.photos?.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Photos</div>
                  <div className="grid grid-cols-3 gap-2">
                    {detail.photos.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="aspect-square block">
                        <img src={url} alt="" className="w-full h-full object-cover rounded" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {detail.videos?.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Vidéos</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {detail.videos.map((url, i) => <video key={i} src={url} controls className="w-full bg-black rounded" />)}
                  </div>
                </div>
              )}

              {detail.admin_note && (
                <div className="bg-slate-50 p-3 text-sm">
                  <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Note admin</div>
                  {detail.admin_note}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-200 flex flex-wrap gap-2 justify-end">
              <button onClick={() => remove(detail)} className="text-sm text-red-600 hover:underline mr-auto">Supprimer</button>
              {detail.status === "pending" && (
                <>
                  <button onClick={() => {
                    const n = prompt("Motif du refus (facultatif) :"); reject(detail, n || undefined);
                  }} className="px-4 py-2 border border-slate-300 text-sm rounded flex items-center gap-1"><X className="w-4 h-4" /> Refuser</button>
                  <button onClick={() => approve(detail)} className="px-4 py-2 bg-emerald-600 text-white text-sm rounded flex items-center gap-1"><Check className="w-4 h-4" /> Approuver et publier</button>
                </>
              )}
              {detail.status === "approved" && detail.approved_vendor_id && (
                <a href="/admin/prestataires" className="px-4 py-2 bg-slate-900 text-white text-sm rounded">Voir dans les prestataires</a>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
