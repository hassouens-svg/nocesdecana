import { describe, expect, it } from "vitest";
import { accessLabel, activityActor, canEditPole, canEditTask, collaboratorName, isPoleLimited, safeRedirect } from "@/lib/collaborators";

describe("accès à l'organisation", () => {
  it("l'historique affiche prénom et nom, ou « Vous »", () => {
    expect(collaboratorName({ first_name: "Claire", last_name: "Mensah" })).toBe("Claire Mensah");
    expect(activityActor({ actor_id: "u2", actor_name: "Claire Mensah" }, "u1")).toBe("Claire Mensah");
    expect(activityActor({ actor_id: "u1", actor_name: "Claire Mensah" }, "u1")).toBe("Vous");
  });

  it("les mariés et les accès complets modifient tous les pôles", () => {
    expect(canEditPole(null, "p1")).toBe(true);
    expect(canEditPole({ scope: "all", pole_ids: ["p1"] }, "p2")).toBe(true);
  });

  it("un accès limité ne modifie que ses pôles et les tâches qui y sont rattachées", () => {
    const c = { scope: "poles", pole_ids: ["p1", "p3"] };
    expect(isPoleLimited(c)).toBe(true);
    expect(canEditPole(c, "p1")).toBe(true);
    expect(canEditPole(c, "p2")).toBe(false);
    expect(canEditPole(c, null)).toBe(false);
    expect(canEditTask(c, { pole_id: "p2" }, ["p3"])).toBe(true);
    expect(canEditTask(c, { pole_id: "p2" }, [])).toBe(false);
  });

  it("décrit l'accès en français", () => {
    expect(accessLabel({ scope: "poles" }, ["Cérémonie", "Déco", "Traiteur"])).toBe("Pôles Cérémonie, Déco et Traiteur · modifie seulement ses pôles");
    expect(accessLabel({ scope: "all" }, [])).toBe("modifie tout");
  });

  it("n'accepte qu'une redirection interne après connexion", () => {
    expect(safeRedirect("/dashboard/taches?pole=1")).toBe("/dashboard/taches?pole=1");
    expect(safeRedirect("//evil.com")).toBeNull();
    expect(safeRedirect("https://evil.com")).toBeNull();
  });
});
