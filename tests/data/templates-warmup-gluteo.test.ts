import { describe, it, expect } from "vitest";
import { WORKOUT_PLAN } from "../../src/data/workout-plan-seed";
import { CYCLE_TEMPLATES } from "../../src/data/cycles-seed";
import type { WorkoutTemplate } from "../../src/lib/db";
import { GRUPO_DO_EXERCICIO } from "../../src/lib/volume-muscular";

const ALL: WorkoutTemplate[] = [...WORKOUT_PLAN, ...CYCLE_TEMPLATES];

describe("aquecimento e glúteo nos templates", () => {
  // Desde 2026-12-10 a fase 1 abre com o aquecimento específico (inferior ou
  // superior); a fase 2 ainda abre com o articular até a Task 4 do plano.
  const AQUECIMENTOS = ["aquecimento-articular", "aquecimento-inferior", "aquecimento-superior"];
  it("todo dia de força começa com cardio leve + aquecimento", () => {
    const force = ALL.filter((t) => [1, 2, 4, 5].includes(t.dayOfWeek));
    expect(force.length).toBeGreaterThan(0);
    for (const t of force) {
      expect(t.exercises[0].exerciseId).toBe("cardio-leve-esteira");
      expect({ id: t.id, aq: AQUECIMENTOS.includes(t.exercises[1].exerciseId) }).toEqual({ id: t.id, aq: true });
    }
  });
  it("a Quarta tem aquecimento articular e bloco de glúteo", () => {
    const quartas = ALL.filter((t) => t.dayOfWeek === 3);
    expect(quartas.length).toBeGreaterThan(0);
    for (const t of quartas) {
      const ids = t.exercises.map((e) => e.exerciseId);
      expect({ id: t.id, aq: ids.slice(0, 2).some((id) => AQUECIMENTOS.includes(id)) }).toEqual({ id: t.id, aq: true });
      // Máquina primeiro (2026-11-09): o fecho de glúteo da quarta é o hip
      // thrust na máquina, leve, com a ponte como plano B dele.
      const subs = t.exercises.map((e) => e.substitutoId);
      expect({ id: t.id, ponte: ids.includes("ponte-gluteo-band") || subs.includes("ponte-gluteo-band") }).toEqual({ id: t.id, ponte: true });
      // Desde 2026-11-09 (Smartfit) o glúteo médio da quarta pode vir da
      // abdutora, da polia ou do solo — o que importa é ele estar lá.
      expect({ id: t.id, medio: ids.some((id) => GRUPO_DO_EXERCICIO[id] === "gluteo-medio") }).toEqual({ id: t.id, medio: true });
    }
  });
});
