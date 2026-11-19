import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { searchRsvpCandidates, searchPartnerCandidates, type RsvpCandidate } from "@/lib/rsvpSearch";
import { emailProgram } from "@/invitations/mapWedding";
import { rsvpRules, rsvpPartnerEntry, rsvpTotalCount, rsvpPresenceChoices, PARTNER_RELATIONS } from "@/lib/rsvpRules";
import { withSiteNames } from "@/lib/envelope";
import { RsvpNotices } from "@/components/public/RsvpNotices";
import { LinkedPartnerConfirm, useLinkedPartner, confirmLinkedPartner } from "@/components/public/LinkedPartnerConfirm";
import { linkedPartnerName, linkedPartnerStatus, type PartnerChoice } from "@/lib/rsvpLinkedPartner";

const DIETARY_OPTIONS = ["Végétarien", "Vegan", "Sans gluten", "Sans lactose", "Halal", "Kasher"];


/**
 * Standard Noces de Cana RSVP. `embedSlug` renders only the form inside an
 * invitation template, coloured through its --inv-* variables.
 */
const RsvpPage = ({ embedSlug }: { embedSlug?: string } = {}) => {
  const params = useParams();
  const slug = embedSlug ?? params.slug;
  const embedded = !!embedSlug;
  const nav = useNavigate();
  const [wedding, setWedding] = useState<any>(null);
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "",
    presence: "", count: 1,
    starter: "", main: "", dessert: "",
    dietary: [] as string[],
    allergy: "",
    message: "",
    answers: {} as Record<string, string>,
    companions: [] as { first_name: string; last_name: string; relation: string }[],
    roster_id: null as string | null,
    candidate_id: null as string | null,
    partner: { first_name: "", last_name: "", relation: "" },
  });
  // The couple may have allowed this guest to invite their partner (guest card in "Invités").
  const [partnerAllowed, setPartnerAllowed] = useState(false);

  // Partner already linked to this guest in the list: the guest may answer for both.
  const linkedPartner = useLinkedPartner(slug, form.candidate_id, form.first_name, form.last_name);
  const [partnerChoice, setPartnerChoice] = useState<PartnerChoice>(null);

  const [roster, setRoster] = useState<RsvpCandidate[]>([]);
  // Partner name suggestions come from the same guest list, without the person answering.
  const partnerRoster = roster;
  const partnerSearch = (list: RsvpCandidate[], q: string) => searchPartnerCandidates(list, q, form.candidate_id);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: w } = await (supabase as any).rpc("get_public_wedding", { _slug: slug }) as { data: any };
      setWedding(withSiteNames(w));
      if (w) {
        const { data: m } = await supabase.rpc("get_public_menus", { _wedding_id: w.id });
        setMenus(m || []);
        const { data: r, error } = await supabase.rpc("rsvp_get_candidates", { _slug: slug });
        if (error) toast.error("La recherche des invités est indisponible. Vous pouvez saisir votre nom manuellement.");
        if (Array.isArray(r)) setRoster(r);
      }
      setLoading(false);
    })();
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const first = form.first_name.trim(), last = form.last_name.trim();
    if (!form.candidate_id && (first.length < 2 || last.length < 2)) { setPartnerAllowed(false); return; }
    const t = setTimeout(async () => {
      const { data } = await (supabase as any).rpc("rsvp_partner_invite_allowed", {
        _slug: slug, _candidate_id: form.candidate_id, _first_name: first, _last_name: last,
      });
      setPartnerAllowed(data === true);
    }, 400);
    return () => clearTimeout(t);
  }, [slug, form.first_name, form.last_name, form.candidate_id]);

  // Keep the companions list length in sync with the guest count
  useEffect(() => {
    const additional = Math.max(0, (form.count || 1) - 1);
    setForm((f) => {
      if (f.companions.length === additional) return f;
      const next = [...f.companions];
      while (next.length < additional) next.push({ first_name: "", last_name: "", relation: "" });
      next.length = additional;
      return { ...f, companions: next };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.count]);

  // Charge la 1ère photo de la galerie pour la miniature OG
  const [ogPhoto, setOgPhoto] = useState<string | undefined>();
  useEffect(() => {
    if (!wedding?.id) return;
    supabase
      .from("gallery_photos")
      .select("storage_path")
      .eq("wedding_id", wedding.id)
      .eq("is_approved", true)
      .order("uploaded_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        const p = data?.[0]?.storage_path;
        if (!p) return;
        const url = /^https?:\/\//.test(p) ? p : supabase.storage.from("gallery").getPublicUrl(p).data.publicUrl;
        setOgPhoto(url);
      });
  }, [wedding?.id]);

  const ogImage = useMemo(
    () => ogPhoto || wedding?.hero_image_url || wedding?.story_image_url || undefined,
    [ogPhoto, wedding]
  );
  useDocumentMeta({
    title: wedding ? `RSVP — ${wedding.partner1_name} & ${wedding.partner2_name}` : "RSVP — Noces de Cana",
    description: "Confirmez votre présence à notre mariage.",
    image: ogImage,
  });

  if (loading && embedded) return <div className="py-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  if (!wedding && embedded) return <p className="text-center py-6">Formulaire indisponible.</p>;
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-gold-dark" /></div>;
  if (!wedding) return <div className="min-h-screen flex items-center justify-center">Mariage introuvable</div>;


  const primary = embedded ? "var(--inv-accent)" : (wedding.primary_color || "#9CAF88");
  const rules = rsvpRules(wedding);
  // Choice menu shown to guests: the dinner first, otherwise any non-cocktail menu still visible on the public page.
  const dinerMenu = menus.find((m) => /^d[iî]ner$/i.test(m.moment)) || menus.find((m) => !/cocktail/i.test(m.moment));

  const toggleDietary = (d: string) => {
    setForm((f) => ({ ...f, dietary: f.dietary.includes(d) ? f.dietary.filter((x) => x !== d) : [...f.dietary, d] }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.presence) return toast.error("Veuillez indiquer votre présence");
    setSubmitting(true);
    try {
      const dietary = rules.dietary ? [...form.dietary] : [];
      if (rules.dietary && form.allergy) dietary.push(`Allergie: ${form.allergy}`);
      const status = form.presence === "yes" ? "yes" : form.presence === "no" ? "no" : "no_response";

      // Let the secured RPC handle guest matching:
      //  · exact (first + last) match → auto-link to that guest
      //  · same first or same last → create a new guest flagged "needs_review"
      //  · no match → create a new guest
      // No frontend lookup here — the couple doesn't always store guest emails
      // in their list, so email matching would create silent duplicates.
      const existingId: string | null = null;


      // Route all writes through the secured SECURITY DEFINER RPC.
      // It validates inputs, restricts writable columns, and prevents cross-guest tampering.
      const rpcStatus = status === "no_response" ? "pending" : status;
      const partnerEntry = rsvpPartnerEntry(partnerAllowed, form.partner);
      const { data: saved, error } = await (supabase as any).rpc("rsvp_upsert_guest", {
        _wedding_id: wedding.id,
        _existing_id: existingId,
        _first_name: form.first_name,
        _last_name: form.last_name,
        _email: form.email || null,
        _phone: form.phone || null,
        _rsvp_status: rpcStatus,
        _guest_count: rsvpTotalCount(rules, form.count, status === "yes" && !!partnerEntry),
        _starter_choice: form.starter || null,
        _main_choice: form.main || null,
        _dessert_choice: form.dessert || null,
        _dietary: dietary,
        _message: form.message || null,
        _rsvp_answers: form.answers,
      });
      if (error) throw error;
      const row = Array.isArray(saved) ? saved[0] : saved;
      const savedId = row?.id || existingId;
      const personalCodeFromRpc: string | null = row?.personal_code || null;
      const tableIdFromRpc: string | null = row?.table_id || null;

      // Send confirmation email when guest confirms presence (personal_code generated by RPC)
      if (savedId && status === "yes" && form.email) {
        const personalCode = personalCodeFromRpc || "";
        let tableLabel = "";
        if (tableIdFromRpc) {
          const { data: t } = await supabase.from("plan_tables").select("name").eq("id", tableIdFromRpc).maybeSingle();
          if (t?.name) tableLabel = t.name;
        }
        const coverPhotoUrl = (wedding as any).couple_photo_url || (wedding as any).hero_image_url || (wedding as any).cover_photo_url || ogPhoto || undefined;

        // Fetch gifts / cagnotte to embed in confirmation email (only if enabled)
        let giftsUrl = "";
        let giftsIntro = "";
        let giftsTitle = "";
        let giftsList: any[] = [];
        let cagnottePaymentUrl = "";
        try {
          const { data: cRows } = await supabase.rpc("get_public_cagnotte", { _wedding_id: wedding.id });
          const c = Array.isArray(cRows) ? cRows[0] ?? null : cRows;
          if ((c as any)?.show_after_rsvp) {
            giftsIntro = (c as any).intro_message || "";
            giftsTitle = (c as any).title || "";
            cagnottePaymentUrl = (c as any).payment_url || "";
            giftsUrl = `${window.location.origin}/${slug}/cadeaux`;
            const { data: gi } = await supabase.from("gift_items").select("title,price,image_url,external_url").eq("wedding_id", wedding.id).is("reserved_by_name", null).order("created_at", { ascending: false }).limit(6);
            giftsList = gi || [];
          }
        } catch {}

        // Programme: exactly the steps shown on the public site (Lovus step photos included)
        let programList: any[] = [];
        try { programList = emailProgram(wedding); } catch {}


        supabase.functions.invoke("send-transactional-email", {
          body: {
            templateName: "rsvp-noces-confirmation",
            recipientEmail: form.email,
            idempotencyKey: `rsvp-${savedId}-${Date.now()}`,
            templateData: {
              guestName: `${form.first_name} ${form.last_name}`.trim(),
              partner1: wedding.partner1_name,
              partner2: wedding.partner2_name,
              weddingDate: wedding.wedding_date,
              venueName: (wedding as any).venue_name,
              venueAddress: (wedding as any).venue_address,
              tableLabel,
              personalCode,
              coverPhotoUrl,
              giftsUrl,
              giftsIntro,
              giftsTitle,
              gifts: giftsList,
              cagnottePaymentUrl,
              program: programList,
              ceremonyLocation: (wedding as any).ceremony_location || (wedding as any).venue_name,
              ceremonyAddress: (wedding as any).ceremony_address || (wedding as any).venue_address,
              ceremonyTime: (wedding as any).ceremony_time,
              receptionLocation: (wedding as any).reception_location,
              receptionAddress: (wedding as any).reception_address,
              receptionTime: (wedding as any).reception_time,
            },
          },
        }).catch(() => {});
      }

      // Register the guest's companions as separate guest rows so the couple
      // sees them in the guest list and can seat them.
      if (savedId && status === "yes" && ((!rules.personalOnly && form.companions.length > 0) || partnerEntry)) {
        const people: any[] = (rules.personalOnly ? [] : form.companions)
          .map((c) => ({ first_name: c.first_name.trim(), last_name: c.last_name.trim(), relation: (c.relation || "").trim() }))
          .filter((c) => c.first_name || c.last_name);
        if (partnerEntry) people.unshift(partnerEntry);
        if (people.length > 0) {
          const { error: pErr } = await (supabase as any).rpc("rsvp_add_plus_ones", {
            _wedding_id: wedding.id,
            _inviter_id: savedId,
            _people: people,
          });
          if (pErr) console.warn("plus-one insert failed", pErr);
        }
      }

      // Notify the wedding owner (push) whenever a guest responds
      if (wedding.user_id) {
        const label = status === "yes" ? "a confirmé sa présence 🎉" : status === "no" ? "ne pourra pas venir" : "a répondu (peut-être)";
        supabase.functions.invoke("push-send", {
          body: {
            user_ids: [wedding.user_id],
            pref_key: "rsvp_received",
            title: "Nouvelle réponse RSVP",
            body: `${form.first_name} ${form.last_name} ${label}`,
            url: `/dashboard/invites`,
            tag: `rsvp-${savedId}`,
          },
        }).catch(() => {});
      }

      // Link the RSVP to the guest-list entry when the guest picked from the suggestions
      if (savedId && form.roster_id) {
        try {
          await (supabase as any).rpc("rsvp_link_roster", {
            _wedding_id: wedding.id,
            _roster_id: form.roster_id,
            _guest_id: savedId,
          });
        } catch { /* non-blocking */ }
      }

      // Same answer for the linked partner when the guest answered for both.
      const partnerStatus = linkedPartnerStatus(form.presence, partnerChoice, linkedPartner, partnerAllowed);
      if (savedId && partnerStatus) await confirmLinkedPartner(wedding.id, savedId, partnerStatus);

      // Email both partners (side of the guest + possible duplicate to check). Sent after the
      // roster link and companions so the side and plus-ones are known.
      if (savedId) {
        supabase.functions.invoke("notify-rsvp", {
          body: { wedding_id: wedding.id, guest_id: savedId, site_url: window.location.origin },
        }).catch(() => {});
      }




      const params = new URLSearchParams({ name: form.first_name });
      if (savedId && status === "yes") params.set("guest", savedId);
      nav(`/${slug}/rsvp/confirmation?${params.toString()}`);
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={embedded ? "text-left" : "min-h-screen bg-gradient-ivory py-12 px-4"}>
      <div className={embedded ? "" : "container-narrow"}>
        {!embedded && <Link to={`/${slug}`} className="text-xs uppercase tracking-widest text-foreground/60 hover:text-gold-dark">← Retour</Link>}
        <div className={embedded ? "hidden" : "text-center my-10"}>
          <div className="text-xs uppercase tracking-[0.4em] mb-3" style={{ color: primary }}>Confirmez votre présence</div>
          <h1 className="display text-4xl md:text-5xl text-soft-black">{wedding.partner1_name} & {wedding.partner2_name}</h1>
        </div>

        <form onSubmit={submit} className={embedded ? "bg-background/95 p-5 md:p-8 rounded-md shadow-sm space-y-6" : "bg-background p-8 md:p-10 shadow-soft space-y-6"}>
          <RsvpNotices notices={rules.notices} position="top" accent={primary} />
          <div>
            <div className="grid md:grid-cols-2 gap-4 relative">
              <NameSuggestField
                label="Prénom"
                value={form.first_name}
                onChange={(v) => setForm({ ...form, first_name: v, roster_id: null, candidate_id: null })}
                onPick={(r) => {
                  if (r.already_registered) {
                    const ok = window.confirm(
                      `Il semble que « ${r.first_name} ${r.last_name || ""} » ait déjà répondu au formulaire.\n\nSouhaitez-vous quand même envoyer une nouvelle réponse ?\n\n(Les mariés recevront votre nouvelle réponse en plus de la précédente.)`
                    );
                    if (!ok) return;
                  }
                  const s = smartSplitName(r.first_name, r.last_name);
                  setForm({ ...form, first_name: s.first, last_name: s.last, roster_id: r.roster_id, candidate_id: r.id });
                }}
                roster={roster}
                queryValue={`${form.first_name} ${form.last_name}`.trim()}
                required
              />
              <NameSuggestField
                label="Nom"
                value={form.last_name}
                onChange={(v) => setForm({ ...form, last_name: v, roster_id: null, candidate_id: null })}
                onPick={(r) => {
                  if (r.already_registered) {
                    const ok = window.confirm(
                      `Il semble que « ${r.first_name} ${r.last_name || ""} » ait déjà répondu au formulaire.\n\nSouhaitez-vous quand même envoyer une nouvelle réponse ?\n\n(Les mariés recevront votre nouvelle réponse en plus de la précédente.)`
                    );
                    if (!ok) return;
                  }
                  const s = smartSplitName(r.first_name, r.last_name);
                  setForm({ ...form, first_name: s.first, last_name: s.last, roster_id: r.roster_id, candidate_id: r.id });
                }}
                roster={roster}
                queryValue={`${form.first_name} ${form.last_name}`.trim()}
                required
              />

            </div>
            {roster.length > 0 && (
              <div className="mt-2 flex items-center justify-between gap-3 flex-wrap">
                <p className="text-xs text-foreground/60 italic">
                  {form.roster_id
                    ? "✓ Vous figurez bien sur la liste des invités."
                    : "Commencez à taper votre nom : nous vérifions s'il figure sur la liste des invités."}
                </p>
                {(form.first_name || form.last_name) && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, first_name: form.last_name, last_name: form.first_name })}
                    className="text-[10px] uppercase tracking-widest text-gold-dark hover:underline"
                  >
                    ↔ Inverser prénom / nom
                  </button>
                )}
              </div>
            )}
          </div>
          <div>
            <Field label="Email" type="email" value={form.email} onChange={(v: string) => setForm({ ...form, email: v })} />
            <p className="mt-2 text-xs text-foreground/60 italic">Pour recevoir et conserver la confirmation par mail.</p>
          </div>
          <Field label="Téléphone (optionnel)" value={form.phone} onChange={(v: string) => setForm({ ...form, phone: v })} />

          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-3">Serez-vous présent·e ?</label>
            <div className={`grid gap-3 ${rsvpPresenceChoices(rules).length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
              {rsvpPresenceChoices(rules).map((v) => ({ v, l: v === "yes" ? "Oui" : v === "no" ? "Non" : "Pas encore sûr" })).map((o) => (
                <button type="button" key={o.v} onClick={() => setForm({ ...form, presence: o.v })}
                  className={`py-4 text-sm uppercase tracking-widest transition-all ${form.presence === o.v ? "text-ivory" : "border border-border bg-secondary/30 text-foreground/70 hover:border-gold-dark"}`}
                  style={form.presence === o.v ? { backgroundColor: primary } : {}}>
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <LinkedPartnerConfirm presence={form.presence} partner={linkedPartner} partnerAllowed={partnerAllowed}
            value={partnerChoice} onChange={setPartnerChoice} accent={primary} />

          {form.presence === "yes" && (
            <>
              {partnerAllowed && (
                <div className="space-y-3 p-6 border" style={{ borderColor: primary }}>
                  <p className="text-sm text-center font-medium" style={{ color: primary }}>
                    Nous vous avons donné la main pour inviter votre conjoint·e 💛
                  </p>
                  <p className="text-xs text-foreground/60 text-center italic">Indiquez son prénom et son nom : vous serez placés ensemble.</p>
                  <div className="grid md:grid-cols-3 gap-3 items-end">
                    <NameSuggestField compact label="Prénom" value={form.partner.first_name}
                      onChange={(v) => setForm({ ...form, partner: { ...form.partner, first_name: v } })}
                      onPick={(r) => { const s = smartSplitName(r.first_name, r.last_name); setForm({ ...form, partner: { ...form.partner, first_name: s.first, last_name: s.last } }); }}
                      roster={partnerRoster} search={partnerSearch}
                      queryValue={`${form.partner.first_name} ${form.partner.last_name}`.trim()} />
                    <NameSuggestField compact label="Nom" value={form.partner.last_name}
                      onChange={(v) => setForm({ ...form, partner: { ...form.partner, last_name: v } })}
                      onPick={(r) => { const s = smartSplitName(r.first_name, r.last_name); setForm({ ...form, partner: { ...form.partner, first_name: s.first, last_name: s.last } }); }}
                      roster={partnerRoster} search={partnerSearch}
                      queryValue={`${form.partner.first_name} ${form.partner.last_name}`.trim()} />
                    <select value={form.partner.relation} aria-label="Lien" onChange={(e) => setForm({ ...form, partner: { ...form.partner, relation: e.target.value } })}
                      className="w-full bg-background border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none">
                      <option value="">— Lien —</option>
                      {PARTNER_RELATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <p className="text-[11px] text-foreground/50 text-center">Laissez vide si votre conjoint·e ne vient pas.</p>
                </div>
              )}
              {!rules.personalOnly && (
                <div>
                  <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Nombre de personnes (vous inclus{partnerAllowed || (partnerChoice === "both" && linkedPartner) ? `, sans ${partnerChoice === "both" && linkedPartner ? linkedPartnerName(linkedPartner) : "votre conjoint·e"}` : ""})</label>
                  <input type="number" min={1} max={10} value={form.count} onChange={(e) => setForm({ ...form, count: parseInt(e.target.value) || 1 })}
                    className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
                </div>
              )}

              {!rules.personalOnly && form.companions.length > 0 && (
                <div className="space-y-3 p-6 bg-secondary/30">
                  <div className="eyebrow text-center">Vos accompagnant·e·s</div>
                  <p className="text-xs text-foreground/60 text-center italic">Merci d'indiquer le nom et prénom de chaque personne qui vous accompagne — ils apparaîtront dans la liste des invités.</p>
                  {(wedding as any).rsvp_companions_message_visible && (wedding as any).rsvp_companions_message && (
                    <p className="text-xs text-foreground/80 text-center whitespace-pre-line">
                      {(wedding as any).rsvp_companions_message}
                    </p>
                  )}
                  {form.companions.map((c, i) => (
                    <div key={i} className="grid md:grid-cols-3 gap-3">
                      <input required value={c.first_name}
                        onChange={(e) => {
                          const next = [...form.companions];
                          next[i] = { ...next[i], first_name: e.target.value };
                          setForm({ ...form, companions: next });
                        }}
                        placeholder={`Prénom accompagnant·e ${i + 1}`}
                        className="w-full bg-background border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none" />
                      <input required value={c.last_name}
                        onChange={(e) => {
                          const next = [...form.companions];
                          next[i] = { ...next[i], last_name: e.target.value };
                          setForm({ ...form, companions: next });
                        }}
                        placeholder="Nom"
                        className="w-full bg-background border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none" />
                      <select
                        required
                        value={c.relation}
                        onChange={(e) => {
                          const next = [...form.companions];
                          next[i] = { ...next[i], relation: e.target.value };
                          setForm({ ...form, companions: next });
                        }}
                        className="w-full bg-background border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none"
                      >
                        <option value="">— Relation —</option>
                        <option value="Mari">Mari</option>
                        <option value="Épouse">Épouse</option>
                        <option value="Époux">Époux</option>
                        <option value="Fiancé·e">Fiancé·e</option>
                        <option value="Compagnon / Compagne">Compagnon / Compagne</option>
                        <option value="Enfant">Enfant</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {dinerMenu && (
                <div className="space-y-4 p-6 bg-secondary/30">
                  <div className="eyebrow text-center">Votre menu</div>
                  <MenuChoice label="Entrée" options={dinerMenu.starters as any[]} value={form.starter} onChange={(v) => setForm({ ...form, starter: v })} />
                  <MenuChoice label="Plat" options={dinerMenu.mains as any[]} value={form.main} onChange={(v) => setForm({ ...form, main: v })} />
                  <MenuChoice label="Dessert" options={dinerMenu.desserts as any[]} value={form.dessert} onChange={(v) => setForm({ ...form, dessert: v })} />
                </div>
              )}

              {rules.dietary && <div>
                <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-3">Régimes alimentaires</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {DIETARY_OPTIONS.map((d) => (
                    <label key={d} className={`flex items-center gap-2 p-3 cursor-pointer text-sm border transition-colors ${form.dietary.includes(d) ? "border-gold-dark bg-secondary" : "border-border bg-background hover:border-foreground/20"}`}>
                      <input type="checkbox" checked={form.dietary.includes(d)} onChange={() => toggleDietary(d)} className="accent-gold" />
                      {d}
                    </label>
                  ))}
                </div>
                <input value={form.allergy} onChange={(e) => setForm({ ...form, allergy: e.target.value })} placeholder="Autre allergie ou intolérance"
                  className="w-full mt-3 bg-secondary/40 border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none" />
              </div>}
            </>
          )}

          {(wedding.rsvp_questions || []).length > 0 && (
            <div className="space-y-4">
              {(wedding.rsvp_questions as any[]).map((q: any, i: number) => (
                <div key={i}>
                  <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{q.label}{q.required && " *"}</label>
                  {q.type === "yesno" ? (
                    <div className="grid grid-cols-2 gap-2">
                      {["Oui","Non"].map(v => (
                        <button type="button" key={v} onClick={() => setForm({ ...form, answers: { ...form.answers, [q.label]: v } })}
                          className={`py-3 text-sm uppercase tracking-widest ${form.answers[q.label]===v ? "text-ivory" : "border border-border bg-secondary/30"}`}
                          style={form.answers[q.label]===v ? { backgroundColor: primary } : {}}>{v}</button>
                      ))}
                    </div>
                  ) : q.type === "choice" ? (
                    <select required={q.required} value={form.answers[q.label] || ""} onChange={e => setForm({ ...form, answers: { ...form.answers, [q.label]: e.target.value } })}
                      className="w-full bg-secondary/40 border border-border py-3 px-4 focus:outline-none focus:border-gold-dark">
                      <option value="">— Choisir —</option>
                      {(q.options || "").split(",").map((o: string) => <option key={o} value={o.trim()}>{o.trim()}</option>)}
                    </select>
                  ) : (
                    <input required={q.required} value={form.answers[q.label] || ""} onChange={e => setForm({ ...form, answers: { ...form.answers, [q.label]: e.target.value } })}
                      className="w-full bg-secondary/40 border border-border py-3 px-4 focus:outline-none focus:border-gold-dark" />
                  )}
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">Un mot pour les mariés (optionnel)</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={4}
              className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none" />
          </div>

          <RsvpNotices notices={rules.notices} position="bottom" accent={primary} />

          <button type="submit" disabled={submitting}
            className="w-full py-4 text-sm tracking-widest uppercase text-ivory transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ backgroundColor: primary }}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Confirmer ma présence
          </button>
        </form>
      </div>
    </div>
  );
};

const Field = ({ label, type = "text", value, onChange, required }: any) => (
  <div>
    <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>
    <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required}
      className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none transition-colors" />
  </div>
);

const NameSuggestField = ({
  label, value, onChange, onPick, roster, queryValue, required, compact, search = searchRsvpCandidates,
}: {
  compact?: boolean;
  search?: (roster: RsvpCandidate[], query: string) => RsvpCandidate[];
  label: string;
  value: string;
  onChange: (v: string) => void;
  onPick: (r: RsvpCandidate) => void;
  roster: RsvpCandidate[];
  queryValue: string;
  required?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const suggestions = useMemo(() => search(roster, queryValue || value), [queryValue, value, roster, search]);

  return (
    <div className="relative">
      {!compact && <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>}
      <input
        type="text"
        value={value}
        required={required}
        autoComplete="off"
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={compact ? label : undefined}
        aria-label={label}
        className={compact
          ? "w-full bg-background border border-border focus:border-gold-dark py-2 px-3 text-sm focus:outline-none"
          : "w-full bg-secondary/40 border border-border focus:border-gold-dark py-3 px-4 focus:outline-none transition-colors"}
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-background border border-border shadow-soft max-h-64 overflow-auto">
          {suggestions.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); onPick(r); setOpen(false); }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-secondary/60 flex items-center justify-between gap-2"
              >
                <span>{r.first_name} {r.last_name || ""}</span>
                {r.already_registered ? (
                  <span className="text-[10px] uppercase tracking-widest text-orange-700 bg-orange-100 border border-orange-200 px-2 py-0.5">Déjà inscrit</span>
                ) : (
                  <span className="text-[10px] uppercase tracking-widest text-gold-dark">Sur la liste</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const MenuChoice = ({ label, options, value, onChange }: { label: string; options: any[]; value: string; onChange: (v: string) => void }) => {
  if (!options || options.length === 0) return null;
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-foreground/60 block mb-2">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-background border border-border focus:border-gold-dark py-3 px-4 text-sm focus:outline-none">
        <option value="">— Choisir —</option>
        {options.map((o: any, i: number) => (
          <option key={i} value={typeof o === "string" ? o : o.name}>{typeof o === "string" ? o : o.name}</option>
        ))}
      </select>
    </div>
  );
};

function smartSplitName(first?: string | null, last?: string | null): { first: string; last: string } {
  const combined = `${(first || "").trim()} ${(last || "").trim()}`.replace(/\s+/g, " ").trim();
  if (!combined) return { first: "", last: "" };
  const tokens = combined.split(" ");
  if (tokens.length === 1) return { first: tokens[0], last: "" };
  // If some tokens are ALL CAPS (2+ letters), treat those as last name
  const upperIdx: number[] = [];
  const otherIdx: number[] = [];
  tokens.forEach((t, i) => {
    const letters = t.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "");
    if (letters.length >= 2 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) {
      upperIdx.push(i);
    } else {
      otherIdx.push(i);
    }
  });
  if (upperIdx.length > 0 && otherIdx.length > 0) {
    return {
      first: otherIdx.map((i) => tokens[i]).join(" "),
      last: upperIdx.map((i) => tokens[i]).join(" "),
    };
  }
  // Fallback: first token = prénom, reste = nom
  return { first: tokens[0], last: tokens.slice(1).join(" ") };
}

export default RsvpPage;
