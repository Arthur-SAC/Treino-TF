import { describe, it, expect } from "vitest";
import { WORKOUT_PLAN } from "../../src/data/workout-plan-seed";
import { CYCLE_TEMPLATES } from "../../src/data/cycles-seed";
import { EXERCISES } from "../../src/data/exercises-seed";
import { estimarDuracaoMin, estimarMioloMin } from "../../src/lib/session-duration";

const tpl = (id: string) => [...WORKOUT_PLAN, ...CYCLE_TEMPLATES].find((t) => t.id === id)!;
const ex = (t: ReturnType<typeof tpl>, id: string) => t.exercises.find((e) => e.exerciseId === id);

describe("búlgaro (entrega C)", () => {
  // Spec 2026-12-10 §3.2: o búlgaro foi pra segunda (Inferior A), junto do leg
  // press, e o goblet foi pra quarta. A adaptação segue a mesma semana (§3.3).
  it("fica na segunda, na variação e na adaptação, 3 séries por lado; a quarta ganha o goblet", () => {
    for (const id of ["v-seg-gluteo-unilateral", "seg-gluteo-mobilidade"]) {
      expect({ id, b: ex(tpl(id), "agachamento-bulgaro") }).toMatchObject({ id, b: { sets: 3, repsTarget: "10-12 cada" } });
    }
    expect(ex(tpl("v-qua-mobilidade-danca"), "agachamento-bulgaro")).toBeUndefined();
    expect(ex(tpl("v-qua-mobilidade-danca"), "agachamento-goblet")).toBeDefined();
  });

  it("o goblet continua sendo o substituto do leg press no Inferior A", () => {
    expect(ex(tpl("v-seg-gluteo-unilateral"), "leg-press-pes-medios")?.substitutoId).toBe("agachamento-goblet");
  });

  it("o miolo de força da variação cabe em 60 min e a duração anunciada é a do estimador", () => {
    for (const id of ["v-seg-gluteo-unilateral", "v-qua-mobilidade-danca"]) {
      const t = tpl(id);
      expect({ id, d: t.durationMin }).toEqual({ id, d: estimarDuracaoMin(t) });
      expect(estimarMioloMin(t)).toBeLessThanOrEqual(60);
    }
  });

  it("a descrição tem viés de glúteo e o lado fraco primeiro", () => {
    const b = EXERCISES.find((e) => e.id === "agachamento-bulgaro")!;
    expect(b.description).toMatch(/levemente inclinado/);
    expect(b.description).toMatch(/lado mais fraco/);
    expect(b.commonMistakes.join(" ")).not.toMatch(/Inclinar tronco demais pra frente/);
  });
});
