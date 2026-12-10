import { describe, it, expect } from "vitest";
import { WORKOUT_PLAN } from "../../src/data/workout-plan-seed";
import { CYCLE_TEMPLATES } from "../../src/data/cycles-seed";
import { EXERCISES } from "../../src/data/exercises-seed";
import { volumeSemanal } from "../../src/lib/volume-muscular";
import { PROIBIDO } from "./faixas";

// Spec 2026-12-10 §3.2: a semana de 5 dias com aquecimento, preparação e
// alongamento. A variação é o topo da fase 1; a adaptação é a mesma semana com
// uma série a menos nos exercícios de 4 séries e sem o último item do miolo.
const ADAPTACAO = WORKOUT_PLAN;
const VARIACAO = CYCLE_TEMPLATES.filter((t) => t.cycle === "variacao");
const MIOLO = (b?: string) => b === "maquina" || b === "solo";

describe("semana de 5 dias da fase 1", () => {
  it("a variação soma exatamente o volume pedido na spec", () => {
    expect(volumeSemanal(VARIACAO)).toEqual({
      "gluteo-max": 22, "gluteo-medio": 15, quadriceps: 17, adutor: 6, posterior: 6,
      peito: 13, costas: 10, biceps: 6, triceps: 6,
    });
  });

  for (const [nome, semana] of [["adaptação", ADAPTACAO], ["variação", VARIACAO]] as const) {
    it(`${nome}: cada dia tem 1 item de preparação e ele é o primeiro do miolo`, () => {
      for (const t of semana) {
        const prep = t.exercises.filter((e) => e.preparacao);
        expect({ id: t.id, n: prep.length }).toEqual({ id: t.id, n: 1 });
        const primeiro = t.exercises.find((e) => MIOLO(e.block))!;
        expect({ id: t.id, prep: prep[0].exerciseId }).toEqual({ id: t.id, prep: primeiro.exerciseId });
      }
    });

    it(`${nome}: abre com a esteira de 4 min e fecha com o alongamento do que treinou`, () => {
      for (const t of semana) {
        const ab = t.exercises[0];
        expect({ id: t.id, ex: ab.exerciseId, reps: ab.repsTarget, bloco: ab.block })
          .toEqual({ id: t.id, ex: "cardio-leve-esteira", reps: "4min", bloco: "aquecimento" });
        const ult = t.exercises.at(-1)!;
        const esperado = [1, 3, 5].includes(t.dayOfWeek) ? "alongamento-inferior" : "alongamento-superior";
        expect({ id: t.id, ex: ult.exerciseId, reps: ult.repsTarget, bloco: ult.block })
          .toEqual({ id: t.id, ex: esperado, reps: "7min", bloco: "alongamento" });
        const esp = [1, 3, 5].includes(t.dayOfWeek) ? "aquecimento-inferior" : "aquecimento-superior";
        expect({ id: t.id, seg: t.exercises[1].exerciseId, reps: t.exercises[1].repsTarget }).toEqual({ id: t.id, seg: esp, reps: "5min" });
      }
    });

    it(`${nome}: nenhum exercício que engrossa ombro ou trapézio`, () => {
      const nome_ = new Map(EXERCISES.map((e) => [e.id, e.name.toLowerCase()]));
      const achados = semana.flatMap((t) =>
        t.exercises
          .filter((e) => e.exerciseId === "puxada-frente-maquina" || PROIBIDO.test(nome_.get(e.exerciseId) ?? ""))
          .map((e) => `${t.id}: ${e.exerciseId}`),
      );
      expect(achados).toEqual([]);
    });
  }

  it("a adaptação tem os mesmos exercícios da variação, uma série a menos nos de 4 e sem o último do miolo", () => {
    const porDia = (s: typeof VARIACAO) => new Map(s.map((t) => [t.dayOfWeek, t]));
    const v = porDia(VARIACAO);
    for (const a of ADAPTACAO) {
      const t = v.get(a.dayOfWeek)!;
      const miolo = t.exercises.filter((e) => MIOLO(e.block));
      const esperado = miolo.slice(0, -1).map((e) => ({ id: e.exerciseId, sets: e.sets === 4 ? 3 : e.sets }));
      const real = a.exercises.filter((e) => MIOLO(e.block)).map((e) => ({ id: e.exerciseId, sets: e.sets }));
      expect({ dia: a.dayOfWeek, real }).toEqual({ dia: a.dayOfWeek, real: esperado });
    }
  });
});
