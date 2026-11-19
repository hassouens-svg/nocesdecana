/** RSVP invitation rules chosen by the couple in Paramètres, with friendly default wording. */
export const DEFAULT_PERSONAL_MESSAGE =
  "Votre invitation vous est strictement personnelle 💛 Nous avons pensé chaque place avec soin et sommes impatients de partager ce jour avec vous.";
export const DEFAULT_CHILDREN_MESSAGE =
  "Pour cette journée, nous avons choisi de célébrer entre adultes : les enfants ne sont malheureusement pas conviés. Merci de tout cœur pour votre compréhension — profitez-en pour vous offrir une belle soirée !";

export type NoticePosition = "top" | "bottom";
export type NoticeSize = "sm" | "md" | "lg";
export type NoticeStyle = { position?: NoticePosition; size?: NoticeSize };
export type ExtraNotice = NoticeStyle & { text: string };
/** Stored in weddings.rsvp_notices. */
export type RsvpNoticeSettings = { personal?: NoticeStyle; children?: NoticeStyle; extras?: ExtraNotice[] };
export type RsvpNotice = { key: string; text: string; position: NoticePosition; size: NoticeSize };

export const MAX_EXTRA_NOTICES = 3;
export const NOTICE_POSITIONS: { id: NoticePosition; label: string }[] = [
  { id: "top", label: "En haut du formulaire" },
  { id: "bottom", label: "En bas, avant d'envoyer" },
];
export const NOTICE_SIZES: { id: NoticeSize; label: string }[] = [
  { id: "sm", label: "Petit" },
  { id: "md", label: "Moyen" },
  { id: "lg", label: "Grand" },
];

const pos = (v: unknown): NoticePosition => (v === "bottom" ? "bottom" : "top");
const size = (v: unknown): NoticeSize => (v === "sm" || v === "lg" ? v : "md");

export function noticeSettings(w: any): RsvpNoticeSettings {
  const raw = w?.rsvp_notices && typeof w.rsvp_notices === "object" ? w.rsvp_notices : {};
  return {
    personal: { position: pos(raw.personal?.position), size: size(raw.personal?.size) },
    children: { position: pos(raw.children?.position), size: size(raw.children?.size) },
    extras: (Array.isArray(raw.extras) ? raw.extras : []).slice(0, MAX_EXTRA_NOTICES)
      .map((e: any) => ({ text: String(e?.text || ""), position: pos(e?.position), size: size(e?.size) })),
  };
}

export type RsvpRules = {
  personalOnly: boolean;
  personalMessage: string;
  childrenNotInvited: boolean;
  childrenMessage: string;
  /** Guests can tell their special diets (couple can turn it off in Menus). */
  dietary: boolean;
  /** Guests may answer "Pas encore sûr" (the couple can keep only Oui / Non in Paramètres). */
  allowMaybe: boolean;
  /** Every sentence shown on the answer form, with its place (top by default) and size. */
  notices: RsvpNotice[];
};

export function rsvpRules(w: any): RsvpRules {
  const personalOnly = !!w?.rsvp_personal_only;
  const childrenNotInvited = !!w?.rsvp_children_message_visible;
  const personalMessage = personalOnly ? (String(w?.rsvp_personal_message || "").trim() || DEFAULT_PERSONAL_MESSAGE) : "";
  const childrenMessage = childrenNotInvited ? (String(w?.rsvp_children_message || "").trim() || DEFAULT_CHILDREN_MESSAGE) : "";
  const st = noticeSettings(w);
  const notices: RsvpNotice[] = [];
  if (personalMessage) notices.push({ key: "personal", text: personalMessage, position: st.personal!.position!, size: st.personal!.size! });
  if (childrenMessage) notices.push({ key: "children", text: childrenMessage, position: st.children!.position!, size: st.children!.size! });
  st.extras!.forEach((e, i) => { if (e.text.trim()) notices.push({ key: `extra-${i}`, text: e.text.trim(), position: e.position!, size: e.size! }); });
  return {
    personalOnly,
    personalMessage,
    childrenNotInvited,
    childrenMessage,
    dietary: w?.rsvp_dietary_enabled !== false,
    allowMaybe: w?.rsvp_allow_maybe !== false,
    notices,
  };
}

export type PresenceChoice = "yes" | "no" | "maybe";

/** Presence buttons shown on both answer forms, in order. */
export function rsvpPresenceChoices(rules: Pick<RsvpRules, "allowMaybe"> | null | undefined): PresenceChoice[] {
  return rules?.allowMaybe === false ? ["yes", "no"] : ["yes", "no", "maybe"];
}

/** Number of people sent with the answer: always 1 when the invitation is personal. */
export function rsvpGuestCount(rules: RsvpRules, requested: number): number {
  if (rules.personalOnly) return 1;
  return Math.max(1, Math.floor(requested || 1));
}

/** Partner the guest names when the couple allowed it ("Nous vous avons donné la main…"). */
export type RsvpPartner = { first_name: string; last_name: string; relation: string };
export const PARTNER_RELATIONS = ["Épouse", "Époux", "Mari", "Femme", "Fiancé·e", "Compagnon / Compagne"];

/** The partner entry sent with the companions, or null when not allowed / not filled. */
export function rsvpPartnerEntry(allowed: boolean, p: RsvpPartner | null | undefined) {
  if (!allowed || !p) return null;
  const first_name = p.first_name.trim();
  const last_name = p.last_name.trim();
  if (!first_name && !last_name) return null;
  return { first_name, last_name, relation: p.relation.trim() || "Conjoint·e", partner: true as const };
}

/** Number of people for the answer: the base count, plus the allowed partner (even on personal invitations). */
export function rsvpTotalCount(rules: RsvpRules, requested: number, partnerAdded: boolean): number {
  return rsvpGuestCount(rules, requested) + (partnerAdded ? 1 : 0);
}
