import { describe, it, expect } from "vitest";
import { WORKOUT_PLAN } from "../../src/data/workout-plan-seed";
import { CYCLE_TEMPLATES } from "../../src/data/cycles-seed";
import { ENTRADA_TEMPLATES } from "../../src/data/entrada-seed";
import type { WorkoutTemplate } from "../../src/lib/db";

const TODOS = [...WORKOUT_PLAN, ...CYCLE_TEMPLATES];

// Dia de inferior: o que carrega quadril/coxa por agachamento, dobradiça ou
// extensão de quadril. Usado abaixo só pra confirmar que a zona 2 não
// programa mais em nenhum deles — a caminhada de 5 km do trabalho pra casa
// já entrega a dose todo dia útil (2026-08-10).
const INFERIOR = [
  "hip-thrust-barra",
  "hip-thrust-unilateral",
  "smith-squat",
  "agachamento-livre",
  "agachamento-sumo",
  "agachamento-bulgaro",
  "stiff",
  "stiff-unilateral",
  "good-morning",
];

const ehInferior = (t: WorkoutTemplate) =>
  t.exercises.some((e) => INFERIOR.includes(e.exerciseId));

describe("correções de programação (Bloco B da spec 2026-07-27)", () => {
  it("nenhum template usa puxada aberta — ela alarga o dorsal", () => {
    const usos = TODOS.filter((t) =>
      t.exercises.some((e) => e.exerciseId === "puxada-frente-maquina"),
    ).map((t) => t.id);
    expect(usos).toEqual([]);
  });

  // Spec 2026-12-10 §3.3: a adaptação é a mesma semana da variação com menos
  // séries, então o búlgaro entra nela (3 séries, na segunda). A carga começa
  // leve (nota do exercício) e a Entrada, que vem antes, segue sem ele.
  it("a Adaptação tem o búlgaro só na segunda, sem séries a mais que a variação", () => {
    const naAdaptacao = WORKOUT_PLAN.filter((t) =>
      t.exercises.some((e) => e.exerciseId === "agachamento-bulgaro"),
    ).map((t) => t.id);
    expect(naAdaptacao).toEqual(["seg-gluteo-mobilidade"]);
  });

  // O stiff saiu da semana (posterior pela flexora, spec §3.2); a dobradiça
  // de quadril que a adaptação ensina agora é o pull-through na polia.
  it("a Adaptação ensina dobradiça de quadril", () => {
    const temHinge = WORKOUT_PLAN.some((t) =>
      t.exercises.some((e) => ["stiff", "good-morning", "stiff-unilateral", "pull-through-polia"].includes(e.exerciseId)),
    );
    expect(temHinge).toBe(true);
  });

  // Desde 2026-09-23 o peito de cima progride. O que continua proibido é o
  // peito pesado de poucas reps (e supino reto/declinado, que nem existe aqui).
  it("o peitoral da hipertrofia não é pesado — 3 séries, 10 reps ou mais", () => {
    const h = CYCLE_TEMPLATES.find((t) => t.id === "h-ter-cintura-costas");
    // Máquina primeiro (2026-11-09): o supino da hipertrofia é o da máquina,
    // com o de halteres como plano B — a regra vale pro slot, seja qual for.
    const supino = h?.exercises.find((e) => e.exerciseId === "supino-inclinado-maquina" || e.exerciseId === "supino-inclinado-halteres");
    expect(supino).toBeDefined();
    expect(supino?.sets).toBeLessThanOrEqual(3);
    expect(Number(supino?.repsTarget.match(/\d+/)?.[0])).toBeGreaterThanOrEqual(10);
  });

  it("nenhum dia de inferior programa mais zona 2 — a caminhada diária já entrega a dose", () => {
    const temZona2 = (t: (typeof TODOS)[number]) =>
      t.exercises.some((e) => e.exerciseId === "cardio-zona2");
    const aindaComZona2 = TODOS.filter((t) => ehInferior(t) && temZona2(t)).map((t) => t.id);
    expect(aindaComZona2).toEqual([]);
  });

  it("a zona 2 não cai mais em nenhum dia de nenhum ciclo — a caminhada diária já entrega a dose", () => {
    const ciclos = [...new Set(TODOS.map((t) => t.cycle))];
    const contagem = Object.fromEntries(
      ciclos.map((c) => [
        c,
        TODOS.filter((t) => t.cycle === c && t.exercises.some((e) => e.exerciseId === "cardio-zona2")).length,
      ]),
    );
    for (const c of ciclos) {
      expect({ ciclo: c, dias: contagem[c as string] }).toEqual({ ciclo: c, dias: 0 });
    }
  });

  // Na Entrada a distribuição costumava ser declarada item por item: a quarta
  // (glúteo médio + solo) fechava com zona 2 por ser o dia LEVE de carga, a
  // terça (postura + core) ficava de fora de propósito. Essa distribuição
  // sumiu inteira em 2026-08-10 — a caminhada de 5 km do trabalho pra casa,
  // todo dia útil, já entrega a dose em quantidade melhor que os 3-4x/semana
  // que a sessão programava.
  it("na Entrada, nenhum dia fecha mais com cardio — a caminhada diária já entrega a dose", () => {
    const temZona2 = (t: WorkoutTemplate) => t.exercises.some((e) => e.exerciseId === "cardio-zona2");
    for (const semana of ["1", "2", "3"]) {
      const comCardio = ENTRADA_TEMPLATES.filter((t) => t.cycle === `entrada-${semana}` && temZona2(t))
        .map((t) => t.id)
        .sort();
      expect(comCardio).toEqual([]);
    }
  });

  it("nenhum dia de inferior da Entrada programa mais zona 2", () => {
    const temZona2 = (t: WorkoutTemplate) => t.exercises.some((e) => e.exerciseId === "cardio-zona2");
    const aindaComZona2 = ENTRADA_TEMPLATES.filter((t) => ehInferior(t) && temZona2(t)).map((t) => t.id);
    expect(aindaComZona2).toEqual([]);
  });
});
