/** RSVP invitation rules chosen by the couple in Paramètres, with friendly default wording. */
export const DEFAULT_PERSONAL_MESSAGE =
  "Votre invitation vous est strictement personnelle 💛 Nous avons pensé chaque place avec soin et sommes impatients de partager ce jour avec vous.";
export const DEFAULT_CHILDREN_MESSAGE =
  "Pour cette journée, nous avons choisi de célébrer entre adultes : les enfants ne sont malheureusement pas conviés. Merci de tout cœur pour votre compréhension — profitez-en pour vous offrir une belle soirée !";

export type RsvpRules = {
  personalOnly: boolean;
  personalMessage: string;
  childrenNotInvited: boolean;
  childrenMessage: string;
};

export function rsvpRules(w: any): RsvpRules {
  const personalOnly = !!w?.rsvp_personal_only;
  const childrenNotInvited = !!w?.rsvp_children_message_visible;
  return {
    personalOnly,
    personalMessage: personalOnly ? (String(w?.rsvp_personal_message || "").trim() || DEFAULT_PERSONAL_MESSAGE) : "",
    childrenNotInvited,
    childrenMessage: childrenNotInvited ? (String(w?.rsvp_children_message || "").trim() || DEFAULT_CHILDREN_MESSAGE) : "",
  };
}

/** Number of people sent with the answer: always 1 when the invitation is personal. */
export function rsvpGuestCount(rules: RsvpRules, requested: number): number {
  if (rules.personalOnly) return 1;
  return Math.max(1, Math.floor(requested || 1));
}
