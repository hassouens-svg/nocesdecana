import { describe, it, expect } from "vitest";
import { showSiteHelpers } from "@/lib/siteHelpers";

describe("help & contact buttons", () => {
  it("are hidden on every guest-facing wedding page", () => {
    for (const p of ["/emmanuella-et-hass", "/emmanuella-et-hass/rsvp", "/emmanuella-et-hass/cadeaux", "/emmanuella-et-hass/photos", "/emmanuella-et-hass/table", "/invitation/emmanuella-et-hass", "/invite/abc12345", "/checkin/xyz"]) {
      expect(showSiteHelpers(p)).toBe(false);
    }
  });
  it("stay on the platform pages", () => {
    for (const p of ["/", "/connexion", "/dashboard/invites", "/admin/messages", "/prestataires"]) {
      expect(showSiteHelpers(p)).toBe(true);
    }
  });
});
