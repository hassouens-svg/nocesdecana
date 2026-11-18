import { describe, expect, it } from "vitest";
import { MAX_COLLABORATORS, activityActor, canAddCollaborator, collaboratorName } from "@/lib/collaborators";

describe("accès à l'organisation", () => {
  it("3 accès maximum par mariage", () => {
    expect(MAX_COLLABORATORS).toBe(3);
    expect(canAddCollaborator(2)).toBe(true);
    expect(canAddCollaborator(3)).toBe(false);
  });
  it("l'historique affiche prénom et nom, ou « Vous »", () => {
    expect(collaboratorName({ first_name: "Claire", last_name: "Mensah" })).toBe("Claire Mensah");
    expect(activityActor({ actor_id: "u2", actor_name: "Claire Mensah" }, "u1")).toBe("Claire Mensah");
    expect(activityActor({ actor_id: "u1", actor_name: "Claire Mensah" }, "u1")).toBe("Vous");
  });
});
