import { describe, expect, it } from "vitest";
import { cargasPorExercicio, datasPorTreino, treinosPorSemana } from "../../src/treino/agregados";
import { semanaISO } from "../../src/rotina/data";
import type { Serie, Sessao } from "../../src/treino/tipos";

const sessao = (id: number, data: string, fimEm?: number): Sessao => ({ id, treino: "t", data, academia: "norte", inicioEm: 1, ...(fimEm ? { fimEm } : {}) });
const serie = (sessaoId: number, ordem: number, exercicio: string, kg: number | null, reps: number | null, feito: boolean): Serie => ({
  sessaoId, prescricao: exercicio, exercicio, ordem, kg, reps, ...(feito ? { feitoEm: 5 } : {}),
});

describe("cargasPorExercicio", () => {
  it("só séries feitas de sessões concluídas", () => {
    const sessoes = [sessao(1, "2026-12-14", 10), sessao(2, "2026-12-15")];
    const series = [
      serie(1, 0, "elevacao-barra", 45, 8, true),
      serie(1, 1, "elevacao-barra", 50, 8, false), // não feita
      serie(2, 0, "elevacao-barra", 80, 8, true), // rascunho
    ];
    expect(cargasPorExercicio(sessoes, series)).toEqual({ "elevacao-barra": [{ kg: 45, reps: 8 }] });
  });

  it("separa por exercício feito de verdade (máquina e barra não se misturam)", () => {
    const sessoes = [sessao(1, "2026-12-14", 10)];
    const series = [serie(1, 0, "elevacao-maquina", 40, 10, true), serie(1, 0, "elevacao-barra", 30, 8, true)];
    const c = cargasPorExercicio(sessoes, series);
    expect(c["elevacao-maquina"]).toEqual([{ kg: 40, reps: 10 }]);
    expect(c["elevacao-barra"]).toEqual([{ kg: 30, reps: 8 }]);
  });
});

describe("treinosPorSemana", () => {
  it("conta sessões, não séries, e pula sessão concluída sem série feita", () => {
    const sessoes = [sessao(1, "2026-12-14", 10), sessao(2, "2026-12-16", 10), sessao(3, "2026-12-17", 10)];
    const series = [serie(1, 0, "a", 1, 1, true), serie(1, 1, "a", 1, 1, true), serie(2, 0, "a", 1, 1, true), serie(3, 0, "a", 1, 1, false)];
    expect(treinosPorSemana(sessoes, series)).toEqual({ [semanaISO("2026-12-14")]: 2 });
  });

  it("sessão que passou da meia-noite conta na semana da data de início", () => {
    // domingo 2026-12-20 23:50 → termina segunda; a data gravada é a do início
    const sessoes = [sessao(1, "2026-12-20", new Date("2026-12-21T00:30:00").getTime())];
    expect(treinosPorSemana(sessoes, [serie(1, 0, "a", 1, 1, true)])).toEqual({ [semanaISO("2026-12-20")]: 1 });
  });

  it("duas sessões concluídas no mesmo dia contam 1 treino (B33)", () => {
    const sessoes = [sessao(1, "2026-12-14", 10), sessao(2, "2026-12-14", 20)];
    const series = [serie(1, 0, "a", 1, 1, true), serie(2, 0, "a", 1, 1, true)];
    expect(treinosPorSemana(sessoes, series)).toEqual({ [semanaISO("2026-12-14")]: 1 });
  });

  it("rascunho não conta", () => {
    expect(treinosPorSemana([sessao(1, "2026-12-14")], [serie(1, 0, "a", 1, 1, true)])).toEqual({});
  });
});

describe("datasPorTreino", () => {
  it("datas distintas por treino, só de sessão concluída com série feita", () => {
    const de = (id: number, treino: string, data: string, fimEm?: number): Sessao => ({ ...sessao(id, data, fimEm), treino });
    const sessoes = [de(1, "t-a", "2026-12-14", 10), de(2, "t-b", "2026-12-15", 10), de(3, "t-a", "2026-12-14", 20), de(4, "t-a", "2026-12-16"), de(5, "t-b", "2026-12-17", 10)];
    const series = [serie(1, 0, "a", 1, 1, true), serie(2, 0, "a", 1, 1, true), serie(3, 0, "a", 1, 1, true), serie(4, 0, "a", 1, 1, true), serie(5, 0, "a", 1, 1, false)];
    expect(datasPorTreino(sessoes, series)).toEqual({ "t-a": ["2026-12-14"], "t-b": ["2026-12-15"] });
  });
});
