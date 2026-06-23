import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Download, Loader2, Sparkles, Gift, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { generateInvitationPdf, generateQrDataUrl } from "@/lib/invitationPdf";
import { toast } from "sonner";

const formatDate = (iso?: string | null) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } catch { return iso; }
};

const RsvpConfirmation = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const name = params.get("name") || "";
  const guestId = params.get("guest");

  const [wedding, setWedding] = useState<any>(null);
  const [guest, setGuest] = useState<any>(null);
  const [qrImg, setQrImg] = useState<string>("");
  const [downloading, setDownloading] = useState(false);
  const [cagnotte, setCagnotte] = useState<any>(null);
  const [gifts, setGifts] = useState<any[]>([]);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: w } = await supabase.from("weddings").select("*").eq("slug", slug).maybeSingle();
      setWedding(w);
      if (guestId) {
        const { data: g } = await supabase.from("guests").select("*").eq("id", guestId).maybeSingle();
        setGuest(g);
        if (g && w?.checkin_token) {
          const url = `${window.location.origin}/checkin/${w.checkin_token}?g=${g.id}`;
          setQrImg(await generateQrDataUrl(url));
        }
      }
      if (w) {
        const { data: c } = await supabase.from("cagnotte").select("*").eq("wedding_id", w.id).maybeSingle();
        setCagnotte(c);
        if ((c as any)?.show_after_rsvp) {
          const { data: gi } = await supabase.from("gift_items").select("*").eq("wedding_id", w.id).order("created_at", { ascending: false });
          setGifts(gi || []);
        }
      }
    })();
  }, [slug, guestId]);

  const qrTargetUrl = useMemo(() => {
    if (!guest || !wedding?.checkin_token) return "";
    return `${window.location.origin}/checkin/${wedding.checkin_token}?g=${guest.id}`;
  }, [guest, wedding]);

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
        photoUrl: wedding.couple_photo_url || wedding.hero_image_url,
        qrUrl: qrTargetUrl,
        primaryColor: wedding.primary_color,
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
    const { error } = await supabase
      .from("gift_items")
      .update({ reserved_by_name: who, reservation_note: note, reserved_at: new Date().toISOString() })
      .eq("id", gift.id);
    if (error) return toast.error(error.message);
    toast.success("Merci ! Votre cadeau est réservé.");
    setGifts((prev) => prev.map((g) => (g.id === gift.id ? { ...g, reserved_by_name: who, reservation_note: note } : g)));
  };

  const showInvitation = guest && guest.rsvp_status === "yes";
  const showGifts = (cagnotte as any)?.show_after_rsvp;
  const primary = wedding?.primary_color || "#9CAF88";

  return (
    <div className="min-h-screen bg-gradient-ivory px-6 py-12">
      <div className="max-w-xl w-full mx-auto text-center animate-fade-up">
        <Sparkles className="w-12 h-12 text-gold-dark mx-auto mb-8" strokeWidth={1.2} />
        <div className="eyebrow mb-4">Réponse enregistrée</div>
        <h1 className="display text-4xl md:text-6xl text-soft-black mb-6 text-balance">
          Merci{name ? `, ${name}` : ""} !
        </h1>
        <div className="gold-divider" />

        {showInvitation ? (
          <>
            <p className="text-lg text-foreground/70 leading-relaxed mb-8">
              Voici votre invitation personnelle avec votre QR code à présenter le jour J.
            </p>

            {qrImg && (
              <div className="bg-background p-6 shadow-soft mb-8 inline-block">
                <img src={qrImg} alt="QR code invitation" className="w-48 h-48 mx-auto" />
                <p className="text-xs uppercase tracking-widest text-foreground/60 mt-3">Votre QR code</p>
              </div>
            )}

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
      </div>

      {showGifts && (
        <div className="max-w-5xl mx-auto mt-16 animate-fade-up">
          <div className="text-center mb-10">
            <Gift className="w-10 h-10 mx-auto mb-4" style={{ color: primary }} strokeWidth={1.2} />
            <div className="eyebrow mb-3">Liste de cadeaux & cagnotte</div>
            <h2 className="display text-3xl md:text-4xl text-soft-black mb-4 text-balance">
              {(cagnotte as any)?.title || "Notre cagnotte"}
            </h2>
            <p className="text-foreground/70 max-w-2xl mx-auto leading-relaxed whitespace-pre-line">
              {(cagnotte as any)?.intro_message ||
                "Votre présence est le plus beau des cadeaux. Mais si vous souhaitez nous faire plaisir, voici quelques idées qui nous feraient chaud au cœur."}
            </p>
            <div className="gold-divider" />
          </div>

          {(cagnotte as any)?.payment_url && (
            <div className="bg-background border border-border p-6 mb-8 text-center shadow-soft">
              {(cagnotte as any)?.description && <p className="text-sm text-foreground/70 mb-4">{(cagnotte as any).description}</p>}
              <a
                href={(cagnotte as any).payment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-8 py-3 text-ivory text-sm uppercase tracking-widest hover:opacity-90"
                style={{ backgroundColor: primary }}
              >
                Participer à la cagnotte
              </a>
            </div>
          )}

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
                    {g.external_url && (
                      <a href={g.external_url} target="_blank" rel="noopener noreferrer" className="text-xs inline-flex items-center gap-1 text-foreground/60 hover:text-foreground">
                        Voir <ExternalLink className="w-3 h-3" />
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
