import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Id, Produto } from "@/catalogo/tipos";
import { comprasDaSemana, daVerbaSeparada } from "@/lista/compras";
import { mesDaSemana, semanaSeguinte } from "@/lista/semana";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { PERFIL, VERBA_CUIDADO_POR_NIVEL_PELE } from "@perfil";
import { ORDEM_COMPRA_CUIDADO } from "@/perfil/conteudo/compra-cuidado";

// A primeira compra de cuidado em fila (rodada final da correção do objetivo, 2026-12-21). Antes, a 1ª semana pedia
// R$ 582 (R$ 382 acima da verba de 200). A conta por mês: o preço do que entra + a reposição média de tudo o que já foi
// comprado antes (preço × 30,44 ÷ dias do ciclo, que a Compras conta em semanas inteiras) ≤ verba do nível da Pele.
// A reposição de verdade oscila com o calendário (mês de 5 segundas): isso fica fora desta conta e está no comentário
// de compra-cuidado.ts.

const DIAS_DO_MES = 365.25 / 12;
const produto = (id: Id): Produto => CATALOGO.produtos.find((p) => p.id === id)!;
const ehCuidado = (p: Produto) => p.atributo !== PERFIL.atributoComida && !daVerbaSeparada(p.atributo);
const cicloDias = (p: Produto) => Math.ceil(p.duraDias! / 7) * 7;
const reposicaoMedia = (p: Produto) => (p.duraDias === undefined ? 0 : (p.precoRef * DIAS_DO_MES) / cicloDias(p));
const ehN2 = (ids: readonly Id[]) => ids.some((id) => (produto(id).nivelMin ?? 1) >= 2);

describe("fila da primeira compra de cuidado", () => {
  it("todo produto de cuidado da fundação está na ordem uma vez (menos o aparador, que entra à parte)", () => {
    const fundacao = new Set(CATALOGO.fases[0].atributos);
    const cuidado = CATALOGO.produtos.filter((p) => ehCuidado(p) && fundacao.has(p.atributo)).map((p) => p.id).sort();
    const naOrdem = ORDEM_COMPRA_CUIDADO.flat();
    expect(new Set(naOrdem).size).toBe(naOrdem.length);
    expect([...naOrdem, "aparador"].sort()).toEqual(cuidado);
    // os de N2 só no fim da fila
    const primeiroN2 = ORDEM_COMPRA_CUIDADO.findIndex(ehN2);
    expect(ORDEM_COMPRA_CUIDADO.slice(primeiroN2).every(ehN2)).toBe(true);
  });

  it("o depoisDe de cada produto é o grupo do mês anterior; o aparador entra já e não segura ninguém", () => {
    ORDEM_COMPRA_CUIDADO.forEach((ids, mes) => {
      for (const id of ids) expect(produto(id).depoisDe, id).toEqual(mes === 0 ? undefined : [...ORDEM_COMPRA_CUIDADO[mes - 1]]);
    });
    expect(produto("aparador").depoisDe).toBeUndefined();
    expect(CATALOGO.produtos.some((p) => p.depoisDe?.includes("aparador"))).toBe(false);
  });

  it("mês a mês, o que entra + a reposição média do que já foi comprado cabe na verba do nível", () => {
    let base = 0;
    const contas = ORDEM_COMPRA_CUIDADO.map((ids) => {
      const verba = ehN2(ids) ? VERBA_CUIDADO_POR_NIVEL_PELE[1] : VERBA_CUIDADO_POR_NIVEL_PELE[0];
      const mes = base + ids.reduce((t, id) => t + produto(id).precoRef, 0);
      base += ids.reduce((t, id) => t + reposicaoMedia(produto(id)), 0);
      return { ids, verba, mes: Math.round(mes * 100) / 100 };
    });
    for (const c of contas) expect(c.mes, c.ids.join("+")).toBeLessThanOrEqual(c.verba);
    // o 1º mês é só preço (nada pra repor ainda): R$ 197
    expect(contas[0].mes).toBe(197);
    // a reposição média do N1 inteiro e do N2 inteiro também cabe
    const n1 = ORDEM_COMPRA_CUIDADO.filter((ids) => !ehN2(ids)).flat().reduce((t, id) => t + reposicaoMedia(produto(id)), 0);
    expect(n1).toBeLessThanOrEqual(VERBA_CUIDADO_POR_NIVEL_PELE[0]);
    expect(base).toBeLessThanOrEqual(VERBA_CUIDADO_POR_NIVEL_PELE[1]);
  });

  // Decisão dela (2026-12-21): compra única, entra já na 1ª semana e passa da verba nesse mês, uma vez só.
  it("o aparador (compra única de ~R$ 290) entra na 1ª semana e passa de propósito, e o texto dele diz", () => {
    expect(produto("aparador").precoRef).toBeGreaterThan(VERBA_CUIDADO_POR_NIVEL_PELE[1]);
    expect(produto("aparador").duraDias).toBeUndefined();
    expect(CATALOGO.instrucoes["p-aparador"].quanto).toMatch(/primeira semana/);
    expect(CATALOGO.instrucoes["p-aparador"].quanto).toMatch(/uma vez só/);
  });

  // O motor de verdade: comprando tudo o que aparece, cada grupo aparece pela primeira vez no mês dele.
  function primeiraVez(niveis: Record<Id, number>): Map<Id, number> {
    const ultima: Record<Id, string> = {};
    const primeira: Record<Id, string> = {};
    const vista = new Map<Id, number>();
    const meses: string[] = [];
    let semana = "2026-W52";
    for (let w = 0; w < 40; w++) {
      const mes = mesDaSemana(semana);
      if (!meses.includes(mes)) meses.push(mes);
      const itens = comprasDaSemana(CATALOGO, "fundacao", semana, { ancora: ANCORA_PADRAO, ultimaCompra: ultima, primeiraCompra: primeira, niveis });
      for (const i of itens) {
        if (!ehCuidado(produto(i.produto))) continue;
        if (!vista.has(i.produto)) vista.set(i.produto, meses.length);
        ultima[i.produto] = semana;
        primeira[i.produto] ??= semana;
      }
      semana = semanaSeguinte(semana);
    }
    return vista;
  }

  it("na Compras, cada grupo aparece no mês dele; o 1º mês soma R$ 197 fora o aparador", () => {
    const vista = primeiraVez({ pele: 1 });
    ORDEM_COMPRA_CUIDADO.forEach((ids, i) => {
      for (const id of ids) expect(vista.get(id), id).toBe(ehN2(ids) ? undefined : i + 1);
    });
    expect(vista.get("aparador")).toBe(1);
    const primeira = comprasDaSemana(CATALOGO, "fundacao", "2026-W52", { ancora: ANCORA_PADRAO, ultimaCompra: {}, primeiraCompra: {}, niveis: { pele: 1 } })
      .filter((i) => ehCuidado(produto(i.produto)) && i.produto !== "aparador");
    expect(primeira.reduce((t, i) => t + i.valor, 0)).toBe(197);
  });

  it("no N2 da Pele: o sérum das dobras entra depois do 4º mês e o gel da noite no mês seguinte", () => {
    const vista = primeiraVez({ pele: 2 });
    expect(vista.get("niacinamida")).toBe(5);
    expect(vista.get("adapaleno")).toBe(6);
  });
});
