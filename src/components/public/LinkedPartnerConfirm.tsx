import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  linkedPartnerAsk, linkedPartnerName, linkedPartnerTexts, registeredByPartnerText,
  type LinkedPartner, type PartnerChoice,
} from "@/lib/rsvpLinkedPartner";

/** The partner linked to the person answering (by picked name, personal link or exact name). */
export function useLinkedPartner(slug: string | undefined, candidateId: string | null | undefined, first: string, last: string) {
  const [partner, setPartner] = useState<LinkedPartner | null>(null);
  useEffect(() => {
    const f = first.trim(), l = last.trim();
    if (!slug || (!candidateId && (f.length < 2 || l.length < 2))) { setPartner(null); return; }
    const t = setTimeout(async () => {
      const { data } = await (supabase as any).rpc("rsvp_get_linked_partner", {
        _slug: slug, _candidate_id: candidateId || null, _first_name: f, _last_name: l,
      });
      const row = Array.isArray(data) ? data[0] : data;
      setPartner(row?.id ? row : null);
    }, 400);
    return () => clearTimeout(t);
  }, [slug, candidateId, first, last]);
  return partner;
}

/** After the answer is saved: give the same answer for the partner (server refuses if they already answered). */
export async function confirmLinkedPartner(weddingId: string, guestId: string, status: "yes" | "no") {
  const { error } = await (supabase as any).rpc("rsvp_confirm_linked_partner", {
    _wedding_id: weddingId, _guest_id: guestId, _status: status,
  });
  if (error) console.warn("partner confirmation failed", error);
}

export function LinkedPartnerConfirm({ presence, partner, partnerAllowed, value, onChange, accent, onAccent = "#fff", rounded }: {
  presence: string; partner: LinkedPartner | null; partnerAllowed?: boolean;
  value: PartnerChoice; onChange: (v: PartnerChoice) => void;
  accent: string; onAccent?: string; rounded?: boolean;
}) {
  const ask = linkedPartnerAsk(presence, partner, partnerAllowed);
  // A new person or a new answer: ask again.
  useEffect(() => { onChange(null); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [partner?.id, presence]);
  if (!ask || !partner) return null;
  const name = linkedPartnerName(partner);
  const r = rounded ? "rounded-lg" : "";
  if (ask === "registered") {
    return (
      <p className={`flex items-center justify-center gap-2 text-xs text-center border px-3 py-2 ${r}`} style={{ borderColor: accent }} data-testid="registered-by-partner">
        <Heart className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        {registeredByPartnerText(partner.first_name || name)}
      </p>
    );
  }
  if (ask === "answered") {
    return (
      <p className={`flex items-center justify-center gap-2 text-xs text-center border px-3 py-2 ${r}`} style={{ borderColor: accent }}>
        <Heart className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        Vous êtes relié·e à {name}, qui a déjà répondu de son côté.
      </p>
    );
  }
  const t = linkedPartnerTexts(presence, name);
  return (
    <div className={`space-y-3 p-4 border ${r}`} style={{ borderColor: accent }} data-testid="linked-partner">
      <p className="flex items-center justify-center gap-2 text-sm text-center" style={{ color: accent }}>
        <Heart className="w-4 h-4 shrink-0" />
        <span>Vous êtes relié·e à <b>{name}</b>, votre conjoint·e.</span>
      </p>
      <p className="text-sm text-center font-medium">{t.question}</p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t.question}>
        {([["both", t.both], ["me", t.me]] as const).map(([v, label]) => (
          <button type="button" key={v} onClick={() => onChange(v)} aria-pressed={value === v}
            className={`min-h-11 px-2 py-2 text-xs uppercase tracking-widest border ${r}`}
            style={value === v ? { background: accent, color: onAccent, borderColor: accent } : {}}>
            {label}
          </button>
        ))}
      </div>
      {value === "both" && (
        <p className="text-[11px] text-center opacity-70">
          {presence === "yes" ? `${name} sera aussi noté·e « présent·e ».` : `${name} sera aussi noté·e « absent·e ».`}
        </p>
      )}
    </div>
  );
}
