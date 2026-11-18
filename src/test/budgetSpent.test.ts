import { describe, expect, it } from "vitest";
import { budgetSpent, totalSpent } from "@/lib/budget";

describe("budget dépensé selon le statut", () => {
  it("entièrement payé : tout le montant compte comme dépensé", () => {
    expect(budgetSpent({ estimated_amount: 1200, actual_amount: 1500, payment_status: "paid" })).toBe(1500);
    expect(budgetSpent({ estimated_amount: 1200, actual_amount: 0, payment_status: "paid" })).toBe(1200);
  });
  it("payé en partie : seul le montant déjà versé compte", () => {
    expect(budgetSpent({ estimated_amount: 2000, paid_amount: 500, payment_status: "deposit" })).toBe(500);
    expect(budgetSpent({ estimated_amount: 2000, paid_amount: 800, payment_status: "balance_due" })).toBe(800);
  });
  it("pas encore payé : rien n'est dépensé, même avec un montant réel", () => {
    expect(budgetSpent({ estimated_amount: 2000, actual_amount: 2000, payment_status: "none" })).toBe(0);
  });
  it("le total additionne chaque dépense selon son statut", () => {
    expect(totalSpent([
      { estimated_amount: 1000, payment_status: "paid" },
      { estimated_amount: 3000, paid_amount: 1000, payment_status: "deposit" },
      { estimated_amount: 500, payment_status: "none" },
    ])).toBe(2000);
  });
});
