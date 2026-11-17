import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Download, Loader2, Sparkles, Gift, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { generateInvitationPdf } from "@/lib/invitationPdf";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { giftVisible, paymentLabel, giftProgress, giftSectionLabel } from "@/lib/gifts";
import { withSiteNames } from "@/lib/envelope";

const formatDate = (iso?: string | null) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } catch { return iso; }
};

const RsvpConfirmation = ({ giftsOnly = false }: { giftsOnly?: boolean }) => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const name = params.get("name") || "";
  const guestId = params.get("guest");

  const [wedding, setWedding] = useState<any>(null);
  const [guest, setGuest] = useState<any>(null);
  const [downloading, setDownloading] = useState(false);
  const [cagnotte, setCagnotte] = useState<any>(null);
  const [gifts, setGifts] = useState<any[]>([]);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: w } = await (supabase as any).rpc("get_public_wedding", { _slug: slug }) as { data: any };
      setWedding(withSiteNames(w));
      if (guestId) {
        // Public, security-definer RPC — returns only a limited summary of the RSVP row
        const { data: g } = await (supabase as any).rpc("rsvp_get_guest_summary", {
          _guest_id: guestId,
          _slug: slug,
        });
        const row = Array.isArray(g) ? g[0] : g;
        if (row) setGuest(row);
      }
      if (w) {
        const { data: cRows } = await supabase.rpc("get_public_cagnotte", { _wedding_id: w.id });
        const c = Array.isArray(cRows) ? cRows[0] ?? null : cRows;
        setCagnotte(c);
        if (giftsOnly || giftVisible(c, "after")) {
          const { data: gi } = await supabase.from("gift_items").select("*").eq("wedding_id", w.id).order("created_at", { ascending: false });
          setGifts(gi || []);
        }
      }
    })();
  }, [slug, guestId, giftsOnly]);

  const handleDownload = async () => {
    if (!wedding || !guest) return;
    setDownloading(true);
    try {
      const blob = await generateInvitationPdf({
        partner1: wedding.partner1_name,
        partner2: wedding.partner2_name,
        date: formatDate(wedding.wedding_date),
        ceremonyLocation: wedding.ceremony_location,
        ceremonyAddress: wedding.ceremony_address,
        ceremonyTime: wedding.ceremony_time,
        receptionLocation: wedding.reception_location,
        receptionAddress: wedding.reception_address,
        receptionTime: wedding.reception_time,
        dressCode: wedding.dress_code,
        guestName: `${guest.first_name} ${guest.last_name || ""}`.trim(),
        guestCount: guest.guest_count,
        menu: { starter: guest.starter_choice, main: guest.main_choice, dessert: guest.dessert_choice },
        program: (wedding.program_items as any[]) || [],
        accommodations: (wedding.accommodations as any[]) || [],
        photoUrl: wedding.couple_photo_url || wedding.hero_image_url,
        primaryColor: wedding.primary_color,
        paletteImageUrl: (wedding as any).palette_image_url,
        paletteColors: (wedding as any).palette_colors,
        giftsUrl: typeof window !== "undefined" ? window.location.href : undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invitation-${guest.first_name}-${wedding.partner1_name}-${wedding.partner2_name}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const reserveGift = async (gift: any) => {
    const who = window.prompt("Votre prénom et nom (pour réserver ce cadeau)", name || "");
    if (!who) return;
    const note = window.prompt("Un petit mot pour les mariés (optionnel)") || null;
    if (who.trim().length > 100 || (note?.length || 0) > 1000) return toast.error("Votre nom ou votre message est trop long.");
    const { error } = await supabase
      .from("gift_items")
      .update({ reserved_by_name: who, reservation_note: note, reserved_at: new Date().toISOString() })
      .eq("id", gift.id);
    if (error) return toast.error(error.message);
    toast.success("Merci ! Votre cadeau est réservé.");
    setGifts((prev) => prev.map((g) => (g.id === gift.id ? { ...g, reserved_by_name: who, reservation_note: note } : g)));
  };

  const showInvitation = guest && guest.rsvp_status === "yes";
  const showGifts = giftsOnly || giftVisible(cagnotte, "after");
  const primary = wedding?.primary_color || "#9CAF88";

  return (
    <div className="min-h-screen bg-gradient-ivory px-6 py-12">
      {!giftsOnly && <div className="max-w-xl w-full mx-auto text-center animate-fade-up">
        <Sparkles className="w-12 h-12 text-gold-dark mx-auto mb-8" strokeWidth={1.2} />
        <div className="eyebrow mb-4">Réponse enregistrée</div>
        <h1 className="display text-4xl md:text-6xl text-soft-black mb-6 text-balance">
          Merci{name ? `, ${name}` : ""} !
        </h1>
        <div className="gold-divider" />

        {showInvitation ? (
          <>
            <p className="text-lg text-foreground/70 leading-relaxed mb-8">
              Merci du fond du cœur pour votre réponse. Votre présence sera notre plus beau cadeau.
              Retrouvez ci-dessous votre invitation personnelle avec tout le programme, les adresses et les informations pratiques.
            </p>

            <button
              onClick={handleDownload}
              disabled={downloading || !wedding}
              className="w-full py-4 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all flex items-center justify-center gap-2 disabled:opacity-50 mb-4"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Télécharger mon invitation PDF
            </button>
          </>
        ) : (
          <p className="text-lg text-foreground/70 leading-relaxed mb-10">
            Nous avons bien reçu votre réponse.
          </p>
        )}

        <Link to={`/${slug}`} className="inline-block text-xs uppercase tracking-widest text-foreground/60 hover:text-gold-dark mt-4">
          ← Retour à la page
        </Link>
      </div>}
      {giftsOnly && <div className="max-w-5xl mx-auto"><Link to={`/${slug}`} className="text-sm text-foreground/70">← Retour à l’invitation</Link></div>}

      {showGifts && (
        <div className={`max-w-5xl mx-auto ${giftsOnly ? "mt-8" : "mt-16"} animate-fade-up`}>
          <div className="text-center mb-10">
            <Gift className="w-10 h-10 mx-auto mb-4" style={{ color: primary }} strokeWidth={1.2} />
            <div className="eyebrow mb-3">{giftSectionLabel(cagnotte)}</div>
            <h2 className="display text-3xl md:text-4xl text-soft-black mb-4 text-balance">
              {(cagnotte as any)?.title || "Un cadeau pour les mariés"}
            </h2>
            <p className="text-foreground/70 max-w-2xl mx-auto leading-relaxed whitespace-pre-line">
              {(cagnotte as any)?.intro_message ||
                "Votre présence est le plus beau des cadeaux. Mais si vous souhaitez nous faire plaisir, voici quelques idées qui nous feraient chaud au cœur."}
            </p>
            <div className="gold-divider" />
          </div>

          {(cagnotte?.payment_url || cagnotte?.iban) && (
            <div className="py-6 mb-8 text-center border-y border-border">
              {(cagnotte as any)?.description && <p className="text-sm text-foreground/70 mb-4">{(cagnotte as any).description}</p>}
              {giftProgress(cagnotte) !== null && <div className="max-w-md mx-auto mb-5"><div className="h-2 bg-secondary"><div className="h-full bg-primary" style={{ width: `${giftProgress(cagnotte)}%` }} /></div><p className="mt-2 text-sm">{Number(cagnotte.current_amount || 0).toLocaleString("fr-FR")} € / {Number(cagnotte.goal_amount).toLocaleString("fr-FR")} €</p></div>}
              {cagnotte?.iban && <p className="mb-4 break-all text-sm">IBAN : {cagnotte.iban}</p>}
              {cagnotte?.payment_url?.startsWith("https://") && <Button asChild><a
                href={(cagnotte as any).payment_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {paymentLabel(cagnotte)}
              </a></Button>}
            </div>
          )}

          {gifts.length > 0 && <h2 className="display text-3xl text-center mb-6">Notre liste de cadeaux</h2>}
          {gifts.length > 0 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {gifts.map((g) => (
                <div key={g.id} className="bg-background border border-border p-4 flex flex-col shadow-soft">
                  {g.image_url && (
                    <img src={g.image_url} alt={g.title} className="aspect-square object-cover w-full mb-3" />
                  )}
                  <h3 className="display text-lg text-soft-black">{g.title}</h3>
                  {g.description && <p className="text-sm text-foreground/70 mt-1 line-clamp-3">{g.description}</p>}
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-medium">{Number(g.price || 0).toLocaleString("fr-FR")} €</span>
                    {g.external_url?.startsWith("https://") && (
                      <a href={g.external_url} target="_blank" rel="noopener noreferrer" className="text-xs inline-flex items-center gap-1 text-foreground/60 hover:text-foreground">
                        Acheter sur le site <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="mt-4">
                    {g.reserved_by_name ? (
                      <div className="text-xs text-center py-2 bg-secondary/50 border border-border">
                        ✓ Réservé par {g.reserved_by_name}
                      </div>
                    ) : (
                      <button
                        onClick={() => reserveGift(g)}
                        className="w-full py-2 text-xs uppercase tracking-widest text-ivory hover:opacity-90"
                        style={{ backgroundColor: primary }}
                      >
                        Je l'offre
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {gifts.length === 0 && !(cagnotte as any)?.payment_url && (
            <p className="text-center text-foreground/50 italic">La liste sera bientôt disponible.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default RsvpConfirmation;
