/** Budget rules: an expense counts as spent only through its payment status. */
export type PaymentStatus = "none" | "deposit" | "balance_due" | "paid";

export const PAYMENT_STATUSES: { id: PaymentStatus; label: string }[] = [
  { id: "none", label: "Pas encore payé" },
  { id: "deposit", label: "Acompte versé" },
  { id: "balance_due", label: "Payé en partie (solde à payer)" },
  { id: "paid", label: "Entièrement payé" },
];

type Item = { estimated_amount?: number | string | null; actual_amount?: number | string | null; paid_amount?: number | string | null; payment_status?: string | null };

const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };

/** Full price of the expense: the real amount when known, otherwise the estimate. */
export function budgetPrice(item: Item) {
  return n(item.actual_amount) || n(item.estimated_amount);
}

export function isPartialStatus(status?: string | null) {
  return status === "deposit" || status === "balance_due";
}

/** Amount counted in "Dépensé": full price once paid, only the amount already paid when partly paid, nothing otherwise. */
export function budgetSpent(item: Item) {
  if (item.payment_status === "paid") return budgetPrice(item);
  if (isPartialStatus(item.payment_status)) {
    const price = budgetPrice(item);
    const paid = n(item.paid_amount);
    return price > 0 ? Math.min(paid, price) : paid;
  }
  return 0;
}

export function totalSpent(items: Item[]) {
  return items.reduce((s, x) => s + budgetSpent(x), 0);
}
