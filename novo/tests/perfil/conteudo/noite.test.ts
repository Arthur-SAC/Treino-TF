import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { PERFIL } from "@perfil";
import { NOITE_APP_MAX_MIN } from "@/perfil/objetivo/metas";
import { MINUTOS_NA_NOITE, minutosDaNoite } from "@/perfil/conteudo/noite";

// OBJETIVO §9: a noite com a noiva é intocável; o bloco do app à noite tem teto de 30 min. Leitura no papel não conta no
// teto (decisão 21 da conferência de 2026-12-21). A noite é o período de antes de dormir (PERFIL.periodos.noiteLivre).
// Lote 1 deixou o sábado A com aparador + pernas (uns 52 min): este teste pegou, e as pernas foram pro domingo à tarde.

const NOITE = PERFIL.periodos.noiteLivre;
const itensDaNoite = CATALOGO.itens.filter((i) => i.periodo === NOITE);

describe("noite: teto de app (F4)", () => {
  it("o teto é 30 min, em metas.ts", () => {
    expect(NOITE_APP_MAX_MIN).toBe(30);
  });

  it("todo item da noite tem os minutos declarados (item novo na noite precisa dizer quanto pesa)", () => {
    const sem = itensDaNoite.filter((i) => MINUTOS_NA_NOITE[i.id] === undefined).map((i) => i.id);
    expect(sem).toEqual([]);
    // e a tabela não guarda item que saiu da noite
    const daNoite = new Set(itensDaNoite.map((i) => i.id));
    expect(Object.keys(MINUTOS_NA_NOITE).filter((id) => !daNoite.has(id))).toEqual([]);
  });

  it("hidratante do corpo e máscara do cabelo ficam fora da noite (depois do banho, todo dia); o cabelo pra dormir entra", () => {
    for (const id of ["hidratante-corpo", "mascara"]) {
      expect(CATALOGO.itens.find((i) => i.id === id)!.periodo, id).toBe("depois-trabalho");
    }
    const cabelo = CATALOGO.itens.find((i) => i.id === "cabelo-noite")!;
    expect(cabelo.periodo).toBe(NOITE);
    expect(cabelo.dias).toEqual(expect.arrayContaining([0, 6]));
    expect(MINUTOS_NA_NOITE["cabelo-noite"]).toBeGreaterThan(0);
  });

  it("leitura no papel não conta; PC desligado e luz apagada são marcos, não tarefa", () => {
    expect(MINUTOS_NA_NOITE.leitura).toBe(0);
    expect(CATALOGO.itens.find((i) => i.id === "leitura")!.resumo).toMatch(/papel/);
    expect(MINUTOS_NA_NOITE["pc-desligado"]).toBe(0);
    expect(MINUTOS_NA_NOITE["luz-apagada"]).toBe(0);
  });

  it("os minutos não são menores que o tempo que a instrução promete (o maior número de \"N min\" do quanto)", () => {
    for (const i of itensDaNoite) {
      const m = MINUTOS_NA_NOITE[i.id];
      if (!m) continue;
      const numeros = [...CATALOGO.instrucoes[i.instrucao].quanto.matchAll(/(\d+)\s*min/g)].map((x) => Number(x[1]));
      if (numeros.length) expect(m, i.id).toBeGreaterThanOrEqual(Math.max(...numeros));
    }
  });

  it(`toda fase, todo dia da semana, no fim de semana A e no B: até ${NOITE_APP_MAX_MIN} min de app à noite`, () => {
    const fora: string[] = [];
    for (const f of CATALOGO.fases) {
      for (let dia = 0; dia <= 6; dia++) {
        for (const v of ["A", "B"] as const) {
          const min = minutosDaNoite(CATALOGO, f.id, dia, v);
          if (min > NOITE_APP_MAX_MIN) fora.push(`${f.id} dia ${dia} ${v}: ${min} min`);
        }
      }
    }
    expect(fora).toEqual([]);
  });

  it("a conta soma só os itens da noite daquele dia e daquela variante", () => {
    // domingo: o creme (liso) entra; sexta: sem leitura nem PC (noite livre)
    const domingo = minutosDaNoite(CATALOGO, "fundacao", 0, "A");
    const segunda = minutosDaNoite(CATALOGO, "fundacao", 1, "A");
    expect(domingo - segunda).toBe(MINUTOS_NA_NOITE.liso);
    expect(minutosDaNoite(CATALOGO, "fase-que-nao-existe", 1, "A")).toBe(0);
  });

  it("as pernas (20 a 30 min) saíram da noite: domingo do fim de semana A, à tarde, depois do banho do cabelo", () => {
    const pernas = CATALOGO.itens.find((i) => i.id === "depilar-pernas")!;
    expect(pernas).toMatchObject({ periodo: "depois-trabalho", dias: [0], variante: "A" });
    for (const f of CATALOGO.fases) {
      const k = f.itens.indexOf("depilar-pernas");
      expect(k, f.id).toBeGreaterThan(f.itens.indexOf("cabelo-lavar"));
      expect(k, f.id).toBeLessThan(f.itens.indexOf("hidratante-corpo"));
    }
  });
});
