import { z } from "zod";
export const giftSettingsSchema = z.object({
  title: z.string().max(200), description: z.string().max(4000).nullable().optional(), intro_message: z.string().max(4000).nullable().optional(),
  payment_url: z.union([z.literal(""), z.string().max(2000).url().startsWith("https://")]).nullable().optional(),
  payment_button_label: z.string().trim().min(1).max(100),
  goal_amount: z.number().nonnegative().nullable(), current_amount: z.number().nonnegative(),
  show_on_invitation: z.boolean(), show_after_rsvp: z.boolean(), iban: z.string().max(100).nullable().optional(),
});
export function giftVisible(cag: any, placement: "invitation" | "after") {
  return placement === "invitation" ? cag?.show_on_invitation !== false : cag?.show_after_rsvp === true;
}
export function paymentLabel(cag: any) { return cag?.payment_button_label || "Faire un cadeau"; }
export function giftProgress(cag: any) {
  const goal = Number(cag?.goal_amount || 0);
  return goal > 0 ? Math.max(0, Math.min(100, Number(cag?.current_amount || 0) / goal * 100)) : null;
}