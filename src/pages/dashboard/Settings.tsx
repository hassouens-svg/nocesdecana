import { useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useWedding } from "@/hooks/useWedding";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { CollaboratorsSettings } from "@/components/settings/CollaboratorsSettings";
import { Upload, Loader2, ExternalLink, Copy, Camera, GraduationCap, Lightbulb, MessageCircleQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { resetAllHints } from "@/components/guides/PageHint";
import { DEFAULT_CHILDREN_MESSAGE, DEFAULT_PERSONAL_MESSAGE, MAX_EXTRA_NOTICES, noticeSettings, type RsvpNoticeSettings } from "@/lib/rsvpRules";
import { NoticeStylePicker } from "@/components/settings/NoticeStylePicker";
import { Plus, Trash2, FileText } from "lucide-react";
import { PDF_PARTS, essentialPdfParts, pdfParts, type PdfParts } from "@/lib/pdfParts";
import { buildInvitationRecap } from "@/lib/invitationRecap";

export default function Settings() {
  const { wedding, refresh, isOwner } = useWedding();
  const [f, setF] = useState<any>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);
  const [previewing, setPreviewing] = useState(false);
  useEffect(() => { if (wedding) setF({ ...wedding, rsvp_notices: noticeSettings(wedding), invitation_pdf_parts: pdfParts((wedding as any).invitation_pdf_parts) }); }, [wedding]);
  if (!wedding || !f) return null;
  const notices: RsvpNoticeSettings = f.rsvp_notices || {};
  const setNotices = (n: RsvpNoticeSettings) => setF({ ...f, rsvp_notices: n });
  const extras = notices.extras || [];
  const parts: PdfParts = f.invitation_pdf_parts || essentialPdfParts();
  const setPart = (k: keyof PdfParts, v: boolean) => setF({ ...f, invitation_pdf_parts: { ...parts, [k]: v } });

  /** Downloads the PDF a guest would get, with the ticked parts (even before saving). */
  const previewPdf = async () => {
    setPreviewing(true);
    try {
      const { data: cag } = await supabase.from("cagnotte").select("*").eq("wedding_id", wedding.id).maybeSingle();
      const { count } = await supabase.from("gift_items").select("id", { count: "exact", head: true }).eq("wedding_id", wedding.id);
      const recap = buildInvitationRecap({ ...wedding, invitation_pdf_parts: parts }, { first_name: "Prénom", last_name: "Invité", personal_code: "NDC-EXEMPLE", table_name: "Table 1" }, cag, count || 0, window.location.origin);
      const { generateInvitationPdf } = await import("@/lib/invitationPdf");
      const blob = await generateInvitationPdf(recap);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Exemple-invitation-${wedding.slug}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      toast.error("Impossible de créer l'exemple de PDF. Réessayez.");
    } finally { setPreviewing(false); }
  };

  const save = async () => {
    const { error } = await supabase.from("weddings").update({
      partner1_name: f.partner1_name, partner2_name: f.partner2_name,
      wedding_date: f.wedding_date || null, rsvp_deadline: f.rsvp_deadline || null,
      email: f.email,
      partner1_email: f.partner1_email?.trim() || null,
      partner2_email: f.partner2_email?.trim() || null,
      notify_rsvp: f.notify_rsvp !== false,
      rsvp_children_message: f.rsvp_children_message || null,
      rsvp_children_message_visible: !!f.rsvp_children_message_visible,
      rsvp_companions_message: f.rsvp_companions_message || null,
      rsvp_companions_message_visible: !!f.rsvp_companions_message_visible,
      rsvp_personal_only: !!f.rsvp_personal_only,
      rsvp_allow_maybe: f.rsvp_allow_maybe !== false,
      rsvp_personal_message: f.rsvp_personal_message?.trim() || null,
      rsvp_notices: { ...notices, extras: extras.filter((e) => e.text.trim()).slice(0, MAX_EXTRA_NOTICES) },
      invitation_pdf_parts: parts,
      souvenirs_public: !!f.souvenirs_public,
      souvenirs_cover_path: f.souvenirs_cover_path || null,
      souvenirs_tagline: f.souvenirs_tagline || null,
    } as any).eq("id", wedding.id);
    if (error) toast.error(error.message); else { toast.success("Paramètres enregistrés"); refresh(); }
  };

  const uploadCover = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${wedding.id}/cover-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("gallery").upload(path, file, { upsert: false });
      if (error) { toast.error(error.message); return; }
      setF({ ...f, souvenirs_cover_path: path });
      toast.success("Couverture chargée — n'oubliez pas d'enregistrer");
    } finally { setUploadingCover(false); }
  };

  const souvenirUrl = `${window.location.origin}/souvenirs/${wedding.slug}`;
  const coverPreview = f.souvenirs_cover_path
    ? supabase.storage.from("gallery").getPublicUrl(f.souvenirs_cover_path).data.publicUrl
    : null;

  return (
    <DashboardLayout title="Paramètres">
      <div className="max-w-xl bg-card border border-border p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marié 1"><input value={f.partner1_name} onChange={e => setF({ ...f, partner1_name: e.target.value })} className="input" /></Field>
          <Field label="Marié 2"><input value={f.partner2_name} onChange={e => setF({ ...f, partner2_name: e.target.value })} className="input" /></Field>
        </div>
        <Field label="Date du mariage"><input type="date" value={f.wedding_date || ""} onChange={e => setF({ ...f, wedding_date: e.target.value })} className="input" /></Field>
        <Field label="Date limite RSVP"><input type="date" value={f.rsvp_deadline || ""} onChange={e => setF({ ...f, rsvp_deadline: e.target.value })} className="input" /></Field>
        <Field label="Email de contact"><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} className="input" /></Field>

        <div className="border-t border-border pt-4 space-y-3">
          <div className="text-xs uppercase tracking-widest text-foreground/60">Mail à chaque réponse d'invité</div>
          <p className="text-xs text-foreground/60">Chacun de vous reçoit un mail dès qu'un invité répond : sa réponse, son côté (le vôtre ou celui de votre conjoint) et une alerte s'il ressemble à quelqu'un déjà dans votre liste.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label={`Email de ${f.partner1_name || "marié·e 1"}`}><input type="email" autoComplete="email" maxLength={255} value={f.partner1_email || ""} onChange={e => setF({ ...f, partner1_email: e.target.value })} placeholder="prenom@exemple.fr" className="input" /></Field>
            <Field label={`Email de ${f.partner2_name || "marié·e 2"}`}><input type="email" autoComplete="email" maxLength={255} value={f.partner2_email || ""} onChange={e => setF({ ...f, partner2_email: e.target.value })} placeholder="prenom@exemple.fr" className="input" /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={f.notify_rsvp !== false} onChange={e => setF({ ...f, notify_rsvp: e.target.checked })} className="w-4 h-4 accent-gold" />
            Recevoir un mail à chaque réponse
          </label>
          {!f.partner1_email && !f.partner2_email && <p className="text-xs text-foreground/60">Tant qu'aucun de vous n'a mis son email, le mail part à l'email de contact.</p>}
          <p className="text-xs text-foreground/60">Pour que ces mails arrivent dans votre boîte principale, ajoutez <span className="font-medium">noreply@notify.nocesdecana.app</span> à vos contacts.</p>
        </div>
        <Field label="URL publique"><div className="text-sm text-foreground/60">nocesdecana.app/{wedding.slug}</div></Field>

        <div className="border-t border-border pt-4 space-y-4">
          <div className="text-xs uppercase tracking-widest text-foreground/60">Messages du formulaire RSVP</div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Réponses proposées aux invités</div>
            <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Réponses proposées aux invités">
              {[
                { v: true, l: "Oui · Non · Pas encore sûr", d: "Vos invités peuvent dire qu'ils ne savent pas encore." },
                { v: false, l: "Oui · Non seulement", d: "Vos invités doivent répondre oui ou non." },
              ].map((o) => {
                const on = (f.rsvp_allow_maybe !== false) === o.v;
                return (
                  <label key={String(o.v)} className={`flex items-start gap-2 p-3 border cursor-pointer text-sm ${on ? "border-gold-dark bg-secondary" : "border-border"}`}>
                    <input type="radio" name="rsvp_allow_maybe" checked={on} onChange={() => setF({ ...f, rsvp_allow_maybe: o.v })} className="w-4 h-4 accent-gold mt-0.5" />
                    <span><span className="font-medium">{o.l}</span><span className="block text-xs text-foreground/60 mt-0.5">{o.d}</span></span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={!!f.rsvp_personal_only}
                onChange={(e) => setF({ ...f, rsvp_personal_only: e.target.checked })}
                className="w-4 h-4 accent-gold mt-0.5"
              />
              <span>
                <span className="font-medium">Invitations strictement personnelles</span>
                <span className="block text-xs text-foreground/60 mt-0.5">La question « Combien serez-vous ? » disparaît : chaque invité répond pour lui seul. Une phrase l'explique sur le formulaire : écrivez-la vous-même, choisissez sa place et sa taille.</span>
              </span>
            </label>
            {f.rsvp_personal_only && (
              <textarea
                rows={2}
                value={f.rsvp_personal_message || ""}
                onChange={(e) => setF({ ...f, rsvp_personal_message: e.target.value })}
                placeholder={DEFAULT_PERSONAL_MESSAGE}
                className="input"
              />
            )}
            {f.rsvp_personal_only && <NoticeStylePicker label="phrase strictement personnelle" value={notices.personal || {}} onChange={(v) => setNotices({ ...notices, personal: v })} />}
          </div>

          <div className="space-y-2">
            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={!!f.rsvp_children_message_visible}
                onChange={(e) => setF({ ...f, rsvp_children_message_visible: e.target.checked })}
                className="w-4 h-4 accent-gold mt-0.5"
              />
              <span>
                <span className="font-medium">Les enfants ne sont pas conviés</span>
                <span className="block text-xs text-foreground/60 mt-0.5">Un message bienveillant s'affiche sur le formulaire, à la place et dans la taille que vous choisissez. Laissez vide pour utiliser le texte proposé.</span>
              </span>
            </label>
            {f.rsvp_children_message_visible && (
              <textarea
                rows={3}
                value={f.rsvp_children_message || ""}
                onChange={(e) => setF({ ...f, rsvp_children_message: e.target.value })}
                placeholder={DEFAULT_CHILDREN_MESSAGE}
                className="input"
              />
            )}
            {f.rsvp_children_message_visible && <NoticeStylePicker label="message sur les enfants" value={notices.children || {}} onChange={(v) => setNotices({ ...notices, children: v })} />}
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Autres phrases ({extras.length}/{MAX_EXTRA_NOTICES})</div>
            <p className="text-xs text-foreground/60">Ajoutez une phrase de votre choix sur le formulaire de réponse (par exemple une précision sur la tenue ou le lieu).</p>
            {extras.map((e, i) => (
              <div key={i} className="space-y-2 border border-border p-3">
                <div className="flex gap-2 items-start">
                  <textarea rows={2} aria-label={`Phrase ${i + 1}`} value={e.text} maxLength={400}
                    onChange={(ev) => setNotices({ ...notices, extras: extras.map((x, j) => (j === i ? { ...x, text: ev.target.value } : x)) })}
                    placeholder="Votre phrase…" className="input" />
                  <button type="button" aria-label={`Supprimer la phrase ${i + 1}`} onClick={() => setNotices({ ...notices, extras: extras.filter((_, j) => j !== i) })} className="text-foreground/50 hover:text-destructive mt-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <NoticeStylePicker label={`phrase ${i + 1}`} value={e} onChange={(v) => setNotices({ ...notices, extras: extras.map((x, j) => (j === i ? { ...x, ...v } : x)) })} />
              </div>
            ))}
            {extras.length < MAX_EXTRA_NOTICES && (
              <button type="button" onClick={() => setNotices({ ...notices, extras: [...extras, { text: "", position: "top", size: "md" }] })}
                className="text-xs uppercase tracking-widest px-3 py-2 border border-border hover:border-gold-dark flex items-center gap-1">
                <Plus className="w-3 h-3" /> Ajouter une phrase
              </button>
            )}
          </div>

          {!f.rsvp_personal_only && <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!f.rsvp_companions_message_visible}
                onChange={(e) => setF({ ...f, rsvp_companions_message_visible: e.target.checked })}
                className="w-4 h-4 accent-gold"
              />
              Afficher un message précisant qui peut être accompagnant·e
            </label>
            <textarea
              rows={2}
              value={f.rsvp_companions_message || ""}
              onChange={(e) => setF({ ...f, rsvp_companions_message: e.target.value })}
              placeholder="Ex : Merci d'indiquer uniquement votre conjoint·e, fiancé·e ou enfant. Les autres accompagnants ne pourront pas être accueillis."
              className="input"
            />
          </div>}
        </div>

        {/* PDF de l'invitation */}
        <div className="border-t border-border pt-4 space-y-3">
          <div className="text-xs uppercase tracking-widest text-foreground/60 flex items-center gap-2">
            <FileText className="w-3 h-3" /> PDF de l'invitation
          </div>
          <p className="text-xs text-foreground/60">Choisissez ce que contient le PDF que vos invités téléchargent après avoir répondu. Par défaut, seulement l'essentiel. Vos noms et la date sont toujours présents.</p>
          <div className="grid sm:grid-cols-2 gap-x-4 gap-y-2" role="group" aria-label="Parties du PDF de l'invitation">
            {PDF_PARTS.map((p) => (
              <label key={p.key} className="flex items-start gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={!!parts[p.key]} onChange={(e) => setPart(p.key, e.target.checked)} className="w-4 h-4 accent-gold mt-0.5" />
                <span>{p.label}{p.hint && <span className="block text-xs text-foreground/60">{p.hint}</span>}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={save} className="text-xs uppercase tracking-widest px-3 py-2 bg-soft-black text-ivory">Enregistrer le PDF</button>
            <button type="button" onClick={previewPdf} disabled={previewing} className="text-xs uppercase tracking-widest px-3 py-2 border border-border hover:border-gold-dark flex items-center gap-1 disabled:opacity-60">
              {previewing ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileText className="w-3 h-3" />} Voir un exemple
            </button>
            <button type="button" onClick={() => setF({ ...f, invitation_pdf_parts: essentialPdfParts() })} className="text-xs uppercase tracking-widest px-3 py-2 border border-border hover:border-gold-dark">
              Revenir à l'essentiel
            </button>
          </div>
        </div>

        {/* Souvenirs publics */}
        <div className="border-t border-border pt-4 space-y-3">
          <div className="text-xs uppercase tracking-widest text-foreground/60 flex items-center gap-2">
            <Camera className="w-3 h-3" /> Souvenirs publics
          </div>

          <label className="flex items-start gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={!!f.souvenirs_public}
              onChange={(e) => setF({ ...f, souvenirs_public: e.target.checked })}
              className="w-4 h-4 accent-gold mt-1"
            />
            <span>
              <span className="font-medium">Rendre nos souvenirs publics sur nocesdecana.app</span>
              <span className="block text-xs text-foreground/60 mt-1">
                Notre mariage apparaîtra dans l'onglet « Souvenirs » du site. Les visiteurs verront uniquement les photos, vidéos et notes vocales que vous avez approuvées dans la galerie.
              </span>
            </span>
          </label>

          {f.souvenirs_public && (
            <div className="pl-6 space-y-3 pt-2">
              <Field label="Petite phrase de présentation (facultatif)">
                <input
                  value={f.souvenirs_tagline || ""}
                  onChange={e => setF({ ...f, souvenirs_tagline: e.target.value })}
                  maxLength={160}
                  placeholder="Une phrase qui résume votre grand jour…"
                  className="input"
                />
              </Field>

              <div>
                <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">Photo de couverture</label>
                <div className="flex items-center gap-3">
                  {coverPreview && (
                    <img src={coverPreview} alt="" className="w-24 h-24 object-cover border border-border" />
                  )}
                  <button
                    type="button"
                    onClick={() => coverRef.current?.click()}
                    disabled={uploadingCover}
                    className="text-xs uppercase tracking-widest px-3 py-2 border border-border hover:border-gold-dark flex items-center gap-1"
                  >
                    {uploadingCover ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                    {coverPreview ? "Changer" : "Choisir une photo"}
                  </button>
                  <input ref={coverRef} type="file" accept="image/*" hidden onChange={e => uploadCover(e.target.files?.[0])} />
                </div>
              </div>

              <div className="bg-muted p-3 text-xs space-y-1">
                <div className="text-foreground/70">Une fois enregistré, vos souvenirs seront visibles ici :</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 break-all text-foreground/80">{souvenirUrl}</code>
                  <button type="button" onClick={() => { navigator.clipboard.writeText(souvenirUrl); toast.success("Lien copié"); }} className="text-foreground/60 hover:text-gold-dark"><Copy className="w-3 h-3" /></button>
                  <a href={souvenirUrl} target="_blank" rel="noopener noreferrer" className="text-foreground/60 hover:text-gold-dark"><ExternalLink className="w-3 h-3" /></a>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button onClick={save} className="px-6 py-3 bg-soft-black text-ivory text-sm uppercase tracking-widest">Enregistrer</button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("ndc:replay-tour"))}
            className="px-6 py-3 border border-border text-sm uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all"
          >
            Relancer la visite guidée
          </button>
        </div>
      </div>
      <div className="max-w-xl">
        <CollaboratorsSettings wedding={wedding} isOwner={isOwner} />
      </div>
      <div className="mt-6">
        <NotificationSettings />
      </div>

      {/* Guides & aide */}
      <div className="mt-6 border border-border bg-card p-5 md:p-6">
        <div className="text-xs uppercase tracking-widest text-foreground/60 flex items-center gap-2 mb-3">
          <GraduationCap className="w-3.5 h-3.5" /> Guides & aide
        </div>
        <p className="text-sm text-foreground/70 mb-4">
          Retrouvez des guides illustrés et de courtes vidéos pour chaque espace, ou posez vos questions à l'assistant IA.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/dashboard/guides"
            className="px-5 py-2.5 bg-gold-dark text-soft-black text-xs uppercase tracking-widest hover:bg-gold-dark/90 transition-colors flex items-center gap-2"
          >
            <GraduationCap className="w-3.5 h-3.5" /> Ouvrir les guides
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("ndc:open-help-chat"))}
            className="px-5 py-2.5 border border-border text-xs uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all flex items-center gap-2"
          >
            <MessageCircleQuestion className="w-3.5 h-3.5" /> Poser une question à l'assistant
          </button>
          <button
            type="button"
            onClick={() => { resetAllHints(); toast.success("Les astuces s'afficheront à nouveau sur chaque page"); }}
            className="px-5 py-2.5 border border-border text-xs uppercase tracking-widest hover:border-gold-dark hover:text-gold-dark transition-all flex items-center gap-2"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Réafficher les astuces de page
          </button>
        </div>
      </div>
      <style>{`.input { width: 100%; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); padding: 0.5rem 0.75rem; }`}</style>
    </DashboardLayout>
  );
}

function Field({ label, children }: any) {
  return <div><label className="text-xs uppercase tracking-widest text-foreground/60 block mb-1">{label}</label>{children}</div>;
}
