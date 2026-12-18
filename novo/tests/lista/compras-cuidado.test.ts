import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { agruparPorAtributo, comprasDaSemana, resumoCompras, type ContextoCompras, type ItemCompra } from "@/lista/compras";
import { ANCORA, COMIDA, catalogoCompras } from "./catalogo-compras";

const c = catalogoCompras();
const ctx: ContextoCompras = { ancora: ANCORA, ultimaCompra: {} };
const ids = (itens: ItemCompra[]) => itens.map((i) => i.produto);
const daSemana = (semana: string, ultimaCompra: Record<string, string> = {}) => comprasDaSemana(c, "fase-x", semana, { ancora: ANCORA, ultimaCompra });
const CUIDADO = ["filtro-uv", "gel-limpeza", "serum-noite", "oleo-capilar", "lenco-seda"];
/** 2026-W51, nada comprado ainda: comida da semana A + os 5 de cuidado da fase. */
const itens = daSemana("2026-W51");
const VERBA = PERFIL.metas.verbaCuidadoMes;

describe("comprasDaSemana: cuidado", () => {
  it("produtos de cuidado entram quando o atributo está ativo na fase", () => {
    expect(ids(itens)).toEqual(expect.arrayContaining(CUIDADO));
    expect(ids(itens)).not.toContain("vela-rara"); // "colecao" não é da fase
  });
  it("produto de comida fora de receita não entra só por estar ativo", () => {
    expect(c.fases.find((f) => f.id === "fase-x")?.atributos).toContain(COMIDA);
    expect(ids(itens)).not.toContain("chia");
  });
  it("fase sem os atributos de cuidado não puxa nenhum", () => expect(comprasDaSemana(c, "fase-y", "2026-W51", ctx)).toEqual([]));
  it("compra única (sem duraDias) some depois de comprada em outra semana", () => {
    expect(ids(daSemana("2026-W52", { "lenco-seda": "2026-W51" }))).not.toContain("lenco-seda");
    expect(ids(daSemana("2027-W30", { "lenco-seda": "2026-W51" }))).not.toContain("lenco-seda");
    expect(ids(daSemana("2026-W51", { "lenco-seda": "2026-W51" }))).toContain("lenco-seda"); // a semana em que comprou
  });
  it("reposição volta quando duraDias vence", () => {
    // filtro 45 dias, comprado na 2026-W51
    const comprado = { "filtro-uv": "2026-W51" };
    expect(ids(daSemana("2026-W52", comprado))).not.toContain("filtro-uv"); // 7 dias
    expect(ids(daSemana("2027-W04", comprado))).not.toContain("filtro-uv"); // 6 semanas = 42 dias
    expect(ids(daSemana("2027-W05", comprado))).toContain("filtro-uv"); // 7 semanas = 49 dias
    expect(ids(daSemana("2027-W08", comprado))).toContain("filtro-uv"); // 70 dias
    expect(ids(daSemana("2026-W51", comprado))).toContain("filtro-uv"); // continua visível na semana da compra
  });
  it("cuidado tem tipo 'cuidado', comprar '1 × <unidade>' e valor = precoRef", () => {
    const serum = itens.find((i) => i.produto === "serum-noite");
    expect(serum).toEqual({
      produto: "serum-noite", lugar: "farmacia", atributo: "brilho", tipo: "cuidado",
      comprar: { quantidade: 1, rotulo: "1\u00a0×\u00a0tubo" }, valor: 52, origens: [],
    });
  });
  it("comida continua com tipo 'alimento'", () => {
    for (const i of itens) expect(i.tipo, i.produto).toBe(CUIDADO.includes(i.produto) ? "cuidado" : "alimento");
  });
});

describe("resumoCompras", () => {
  it("falta por lugar ignora os marcados", () => {
    const r = resumoCompras(itens, new Set(["filtro-uv"]), 0);
    expect(r.faltaPorLugar.farmacia).toBe(18 + 52);
    expect(r.faltaPorLugar.online).toBe(31);
  });
  it("falta total e itens faltando somam os três lugares", () => {
    const tudo = resumoCompras(itens, new Set(), 0);
    expect(tudo.itensFaltando).toBe(itens.length);
    expect(tudo.faltaTotal).toBeCloseTo(itens.reduce((s, i) => s + i.valor, 0));
    expect(tudo.faltaTotal).toBeCloseTo(tudo.faltaPorLugar.mercado + tudo.faltaPorLugar.farmacia + tudo.faltaPorLugar.online);
    const marcados = resumoCompras(itens, new Set(["cevada", "lenco-seda"]), 0);
    expect(marcados.itensFaltando).toBe(itens.length - 2);
  });
  it("lugar sem item dá zero", () => {
    const soMercado = itens.filter((i) => i.lugar === "mercado");
    expect(resumoCompras(soMercado, new Set(), 0).faltaPorLugar).toEqual({ mercado: expect.any(Number), farmacia: 0, online: 0 });
  });
  it("verba: só cuidado conta, comida nunca", () => {
    const r = resumoCompras(itens, new Set(), 0);
    expect(r.verba.faltaCuidado).toBe(40 + 18 + 52 + 23 + 31);
  });
  it("verba: gasto do mês reduz o livre e mostra quanto passa", () => {
    expect(VERBA).toBe(150); // a do perfil de exemplo
    const r = resumoCompras(itens, new Set(), 120);
    expect(r.verba).toEqual({ limite: VERBA, gastoNoMes: 120, faltaCuidado: 164, livre: 30, passa: 134 });
  });
  it("verba: o marcado sai do que falta, e gasto acima do limite não deixa livre negativo", () => {
    const r = resumoCompras(itens, new Set(["serum-noite"]), 190);
    expect(r.verba).toEqual({ limite: VERBA, gastoNoMes: 190, faltaCuidado: 112, livre: 0, passa: 112 });
    expect(resumoCompras(itens, new Set(), 0).verba).toMatchObject({ livre: 150, passa: 14 });
  });
  it("aceita um conjunto só de leitura", () => {
    const marcados: ReadonlySet<string> = new Set(["gel-limpeza"]);
    expect(resumoCompras(itens, marcados, 0).verba.faltaCuidado).toBe(164 - 18);
  });
});

describe("agruparPorAtributo", () => {
  it("agrupa por atributo com comida primeiro, depois a ordem da fase", () => {
    // na fase, "aroma" vem antes do de comida; mesmo assim a comida abre a lista
    expect(agruparPorAtributo(c, "fase-x", itens, "mercado").map((g) => g.atributo)).toEqual([COMIDA, "aroma"]);
    expect(agruparPorAtributo(c, "fase-x", itens, "farmacia").map((g) => g.atributo)).toEqual(["brilho"]);
  });
  it("mantém a ordem dos itens dentro do grupo e filtra pelo lugar", () => {
    const [comida] = agruparPorAtributo(c, "fase-x", itens, "mercado");
    expect(ids(comida.itens)).toEqual(ids(itens.filter((i) => i.lugar === "mercado" && i.tipo === "alimento")));
    expect(agruparPorAtributo(c, "fase-x", itens, "farmacia")[0].itens.map((i) => i.produto)).toEqual(["filtro-uv", "gel-limpeza", "serum-noite"]);
  });
  it("atributo fora da fase vai por último, por id", () => {
    const solto = (produto: string, atributo: string): ItemCompra => ({
      produto, lugar: "online", atributo, tipo: "cuidado", comprar: { quantidade: 1, rotulo: "1 × unidade" }, valor: 1, origens: [],
    });
    const online = [solto("z1", "zeta"), solto("c1", "colecao"), ...itens];
    expect(agruparPorAtributo(c, "fase-x", online, "online").map((g) => g.atributo)).toEqual(["aroma", "colecao", "zeta"]);
  });
  it("lugar sem item: nenhum grupo", () => expect(agruparPorAtributo(c, "fase-x", [], "online")).toEqual([]));
});
