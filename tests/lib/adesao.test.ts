import { describe, it, expect } from "vitest";
import { contarAdesao } from "../../src/lib/adesao";
import { SEQUENCIAS_FLEX } from "../../src/lib/flex-progression";

const JANELA = ["2026-10-05", "2026-10-06", "2026-10-07"];

describe("contar a adesão da janela", () => {
  it("conta dias distintos dentro da janela e ignora o que está fora", () => {
    const a = contarAdesao(JANELA, {
      sessoes: [{ date: "2026-10-05" }, { date: "2026-10-05" }, { date: "2026-10-07" }, { date: "2026-10-01" }],
      checks: [
        { date: "2026-10-05", itemId: "caminhada-trabalho", done: true },
        { date: "2026-10-06", itemId: "caminhada-trabalho", done: false },
        { date: "2026-10-06", itemId: "caes", done: true },
        { date: "2026-10-07", itemId: "caminhada-fds", done: true },
      ],
      logs: [
        { date: "2026-10-05", waterMl: 0, activeBreakCount: 0, sleepAt: "22:10" },
        { date: "2026-10-06", waterMl: 0, activeBreakCount: 0, sleepAt: "23:40" },
      ],
      praticas: [
        { date: "2026-10-06", sequenceId: SEQUENCIAS_FLEX.noite[0], completed: true },
        { date: "2026-10-07", sequenceId: SEQUENCIAS_FLEX.manha[0], completed: true },
      ],
    }, "22:30", "caminhada");
    expect(a).toEqual({ dias: 3, treinos: 2, diasCardio: 2, noitesNoAlvo: 1, alongamentosNoite: 1, noitesComBloco: 3 });
  });
});

describe("diasCardio com cardio pós-treino na sessão", () => {
  // 2026-10-05 é segunda; 2026-10-10 é sábado.
  const J = ["2026-10-05", "2026-10-06", "2026-10-10"];
  const base = { checks: [], logs: [], praticas: [] };
  const cardio = { exerciseId: "cardio-pos-treino" };
  const forca = { exerciseId: "agachamento" };

  it("dia útil com cardio-pos-treino na sessão conta; sem ele não", () => {
    const a = contarAdesao(J, { ...base, sessoes: [{ date: "2026-10-05", exercises: [forca, cardio] }, { date: "2026-10-06", exercises: [forca] }] }, "22:30", "carro");
    expect(a.diasCardio).toBe(1);
  });
  it("fim de semana segue pelo check da caminhada, não pela sessão", () => {
    const a = contarAdesao(J, { ...base, sessoes: [{ date: "2026-10-10", exercises: [cardio] }], checks: [] }, "22:30", "carro");
    expect(a.diasCardio).toBe(0);
    const b = contarAdesao(J, { ...base, sessoes: [], checks: [{ date: "2026-10-10", itemId: "caminhada-fds", done: true }] }, "22:30", "carro");
    expect(b.diasCardio).toBe(1);
  });
  it("o histórico de carro continua contando depois de trocar pra caminhada", () => {
    const a = contarAdesao(J, { ...base, sessoes: [{ date: "2026-10-05", exercises: [cardio] }] }, "22:30", "caminhada");
    expect(a.diasCardio).toBe(1);
  });
  it("a sessão e o check da caminhada no mesmo dia contam um dia só", () => {
    const a = contarAdesao(J, { ...base, sessoes: [{ date: "2026-10-05", exercises: [cardio] }], checks: [{ date: "2026-10-05", itemId: "caminhada-fds", done: true }] }, "22:30", "esteira");
    expect(a.diasCardio).toBe(1);
  });
});
