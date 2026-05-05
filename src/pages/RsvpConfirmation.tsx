import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Download, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { generateInvitationPdf, generateQrDataUrl } from "@/lib/invitationPdf";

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

  const showInvitation = guest && guest.rsvp_status === "yes";

  return (
    <div className="min-h-screen bg-gradient-ivory flex items-center justify-center px-6 py-12">
      <div className="max-w-xl w-full text-center animate-fade-up">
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
    </div>
  );
};

export default RsvpConfirmation;
