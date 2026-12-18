import { describe, expect, it } from "vitest";
import { CATALOGO } from "../../src/catalogo";
import { resumir } from "../../src/treino/resumo";
import type { Serie } from "../../src/treino/tipos";

const t = CATALOGO.treinos.find((x) => x.id === "pernas-seg")!;
const total = t.exercicios.reduce((n, p) => n + p.series, 0);
const s = (prescricao: string, ordem: number, exercicio: string, kg: number, reps: number, feito = true): Serie => ({
  sessaoId: 1, prescricao, exercicio, ordem, kg, reps, ...(feito ? { feitoEm: 9 } : {}),
});
const U = (kg: number, reps: number) => ({ kg, reps });
const MIN = 60_000;

describe("resumir", () => {
  it("duração arredondada, séries feitas do total e volume Σ kg×reps (só feitas)", () => {
    const series = [s("elevacao-maquina", 0, "elevacao-maquina", 40, 10), s("elevacao-maquina", 1, "elevacao-maquina", 50, 8), s("elevacao-maquina", 2, "elevacao-maquina", 99, 9, false)];
    const r = resumir(t, CATALOGO, series, {}, 0, 47 * MIN + 31_000);
    expect(r).toMatchObject({ duracaoMin: 48, seriesFeitas: 2, seriesTotal: total, volumeKg: 800 });
    expect(r.subiu).toEqual([]);
  });
  it("M1: duração de mais de 4 h (rascunho de outro dia continuado) sai como null, não '1450 min'", () => {
    const series = [s("elevacao-maquina", 0, "elevacao-maquina", 40, 10)];
    expect(resumir(t, CATALOGO, series, {}, 0, 1450 * MIN).duracaoMin).toBeNull();
    expect(resumir(t, CATALOGO, series, {}, 0, 241 * MIN).duracaoMin).toBeNull();
    expect(resumir(t, CATALOGO, series, {}, 0, 240 * MIN).duracaoMin).toBe(240);
  });
  it("subiu: maior kg feito acima do maior kg da última vez", () => {
    const r = resumir(t, CATALOGO, [s("elevacao-maquina", 0, "elevacao-barra", 45, 8), s("elevacao-maquina", 1, "elevacao-barra", 40, 8)], { "elevacao-barra": [U(40, 8), U(35, 8)] }, 0, MIN);
    expect(r.subiu).toEqual([{ exercicio: "elevacao-barra", nome: "Elevação de quadril com barra", antes: 40, agora: 45 }]);
  });
  it("igual ou menor não entra", () => {
    const r = resumir(t, CATALOGO, [s("elevacao-maquina", 0, "elevacao-barra", 40, 8)], { "elevacao-barra": [U(40, 8)] }, 0, MIN);
    expect(r.subiu).toEqual([]);
  });
  it("barra hoje contra máquina da semana passada não entra", () => {
    const r = resumir(t, CATALOGO, [s("elevacao-maquina", 0, "elevacao-barra", 45, 8)], { "elevacao-maquina": [U(40, 10)], "elevacao-barra": null }, 0, MIN);
    expect(r.subiu).toEqual([]);
  });
  it("bloco com troca no meio: séries e volume contam as duas variantes; subiu olha cada uma", () => {
    const series = [s("elevacao-maquina", 0, "elevacao-maquina", 50, 10), s("elevacao-maquina", 1, "elevacao-maquina", 50, 10), s("elevacao-maquina", 2, "elevacao-barra", 30, 8), s("elevacao-maquina", 3, "elevacao-barra", 30, 8)];
    const r = resumir(t, CATALOGO, series, { "elevacao-maquina": [U(45, 10)], "elevacao-barra": [U(30, 8)] }, 0, MIN);
    expect(r.seriesFeitas).toBe(4);
    expect(r.volumeKg).toBe(2 * 500 + 2 * 240);
    expect(r.subiu.map((x) => x.exercicio)).toEqual(["elevacao-maquina"]);
  });
  it("primeira vez não entra", () => {
    const r = resumir(t, CATALOGO, [s("elevacao-maquina", 0, "elevacao-maquina", 40, 10)], { "elevacao-maquina": null }, 0, MIN);
    expect(r.subiu).toEqual([]);
  });
});
