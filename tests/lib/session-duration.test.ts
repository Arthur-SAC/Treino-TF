import { describe, it, expect } from "vitest";
import { segundosDeTrabalho, estimarDuracaoMin, estimarMioloMin, duracaoDoModoMin, SEG_PREPARACAO } from "../../src/lib/session-duration";

describe("segundos de trabalho por série", () => {
  it.each([
    ["5min", 300],
    ["15-20min", 1200],
    ["30-45s", 45],
    ["20m", 30],
    ["10-12", 36],
    ["12 (LEVE)", 36],
    ["15-20 (bombeamento)", 60],
    ["12 cada", 72],
    ["6 trocas cada lado", 36],
    ["sem número", 30],
  ])("%s → %i s", (reps, esperado) => {
    expect(segundosDeTrabalho(reps)).toBe(esperado);
  });
});

describe("estimativa da sessão", () => {
  it("soma séries × (trabalho + descanso) + 1 min de troca por exercício", () => {
    const min = estimarDuracaoMin({
      exercises: [
        { exerciseId: "cardio-leve-esteira", sets: 1, repsTarget: "5min", restSec: 0 },
        { exerciseId: "hip-thrust-barra", sets: 3, repsTarget: "10-12", restSec: 90 },
      ],
    });
    // (300 + 60) + (3 × (36 + 90) + 60) = 360 + 438 = 798 s ≈ 13,3 min
    expect(min).toBe(13);
  });
});

describe("moldura da sessão", () => {
  const item = (preparacao?: true) => ({
    exerciseId: "leg-press", sets: 4, repsTarget: "12", restSec: 90, block: "maquina" as const, preparacao,
  });
  const tpl = (preparacao?: true) => ({
    exercises: [
      { exerciseId: "bike", sets: 1, repsTarget: "10min", restSec: 0, block: "aquecimento" as const },
      item(preparacao),
      { exerciseId: "alongar", sets: 1, repsTarget: "7min", restSec: 0, block: "alongamento" as const },
    ],
  });

  it("estimarMioloMin conta só máquina e solo, sem aquecimento nem alongamento", () => {
    expect(estimarMioloMin(tpl())).toBe(Math.round((4 * (36 + 90) + 60) / 60));
    expect(estimarMioloMin(tpl())).toBe(9);
  });

  it("estimarMioloMin ignora a preparação", () => {
    expect(estimarMioloMin(tpl(true))).toBe(9);
  });

  it("a preparação soma 174 s antes de arredondar", () => {
    expect(SEG_PREPARACAO).toBe(174);
    const base = (600 + 60) + (4 * (36 + 90) + 60) + (420 + 60);
    expect(estimarDuracaoMin(tpl())).toBe(Math.round(base / 60));
    expect(estimarDuracaoMin(tpl(true))).toBe(Math.round((base + 174) / 60));
  });
});

describe("duração da lista que o modo serve", () => {
  const item = (exerciseId: string, repsTarget: string, sets = 1) => ({ exerciseId, sets, repsTarget, restSec: 0 });
  const t = { exercises: [item("agachamento", "10"), item("cardio-pos-treino", "20min")] };

  it("de carro e na pausa conta o cardio pós-treino; a pé e na esteira não", () => {
    expect(duracaoDoModoMin(t, "carro")).toBe(estimarDuracaoMin(t));
    expect(duracaoDoModoMin(t, "pausada")).toBe(estimarDuracaoMin(t));
    const sem = estimarDuracaoMin({ exercises: [t.exercises[0]] });
    expect(duracaoDoModoMin(t, "caminhada")).toBe(sem);
    expect(duracaoDoModoMin(t, "esteira")).toBe(sem);
    expect(sem).toBeLessThan(estimarDuracaoMin(t) - 19);
  });
});
