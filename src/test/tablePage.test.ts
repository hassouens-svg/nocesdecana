import { describe, expect, it } from "vitest";
import { tablePaymentUrl } from "../lib/tablePage";

describe("table payment visibility", () => {
  it("shows the configured donation link when enabled", () => {
    expect(tablePaymentUrl(true, "https://revolut.me/couple")).toBe("https://revolut.me/couple");
  });
  it("hides donations when the couple disables them", () => {
    expect(tablePaymentUrl(false, "https://revolut.me/couple")).toBeNull();
  });
  it("rejects unsafe payment links", () => {
    expect(tablePaymentUrl(true, "javascript:alert(1)")).toBeNull();
  });
});