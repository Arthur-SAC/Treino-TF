import { describe, expect, it } from "vitest";
import { comprasDaSemana, gramasPorPorcao, refeicoesDaSemana, type ContextoCompras, type ItemCompra } from "@/lista/compras";
import { ANCORA, catalogoCompras } from "./catalogo-compras";

const c = catalogoCompras();
const ctx: ContextoCompras = { ancora: ANCORA, ultimaCompra: {} };
const ids = (itens: ItemCompra[]) => itens.map((i) => i.produto);
const daSemana = (semana: string, contexto = ctx) => comprasDaSemana(c, "fase-x", semana, contexto);
const itemDe = (itens: ItemCompra[], produto: string) => {
  const achado = itens.find((i) => i.produto === produto);
  if (!achado) throw new Error(`sem ${produto}`);
  return achado;
};
/** 2026-W51 é semana A. */
const item = (produto: string) => itemDe(daSemana("2026-W51"), produto);

describe("refeicoesDaSemana", () => {
  it("lista as refeições de segunda a domingo, com o dia da semana (0 = domingo)", () => {
    const r = refeicoesDaSemana(c, "fase-x", "2026-W51", ANCORA);
    expect(r[0]).toMatchObject({ dia: 1, refeicao: { id: "almoco-x" }, receita: { id: "bowl-cevada" } });
    expect(r.at(-1)).toMatchObject({ dia: 0, refeicao: { id: "jantar-x" } });
    expect(r.filter((x) => x.dia === 6).map((x) => x.refeicao.id)).toEqual(["lanche-x", "jantar-sab-a"]);
    expect(r).toHaveLength(5 + 3 + 5 + 1);
  });
  it("rodízio resolve a receita da semana", () => {
    expect(refeicoesDaSemana(c, "fase-x", "2026-W52", ANCORA).find((x) => x.dia === 6 && x.refeicao.id === "jantar-sab-b")?.receita.id).toBe("torta-milho");
  });
  it("fase sem cardápio: nenhuma refeição", () => expect(refeicoesDaSemana(c, "fase-y", "2026-W51", ANCORA)).toEqual([]));
});

describe("gramasPorPorcao", () => {
  it("divide a panela pelas porções e arredonda ao inteiro", () => {
    expect(gramasPorPorcao(c.receitas.find((r) => r.id === "torta-milho")!)).toEqual([{ produto: "fuba", gramas: 90 }, { produto: "milho-lata", gramas: 50 }]);
    expect(gramasPorPorcao(c.receitas.find((r) => r.id === "pudim-chia")!)).toEqual([{ produto: "chia", gramas: 33 }]);
  });
});

describe("comprasDaSemana: comida", () => {
  it("soma as porções dos dias da semana e arredonda a peso pra cima em 50 g", () => {
    // bowl com 110 g de cevada: almoço seg–sex + jantar dom–qui + sábado A = 11 porções → 1.210 g
    expect(item("cevada").gramasExatas).toBe(1210);
    expect(item("cevada").comprar).toEqual({ quantidade: 1250, rotulo: "1.250\u00a0g" });
    expect(item("cevada").conta).toBe("conta: 1.210\u00a0g");
    expect(item("cevada").tipo).toBe("alimento");
    expect(item("cevada").lugar).toBe("mercado");
  });
  it("receita que rende 2 porções conta metade da panela por porção", () => {
    // torta rende 2; no sábado B ela come 2 porções → a panela inteira (180 g de fubá) uma vez
    const fuba = itemDe(daSemana("2026-W52"), "fuba");
    expect(fuba.gramasExatas).toBe(180);
    expect(fuba.origens).toEqual([{ receita: "torta-milho", vezes: 2, gramas: 180 }]);
  });
  it("pacote: soma antes de arredondar (3 × 70 g de lata de 200 g = 2 latas)", () => {
    expect(item("milho-lata").comprar).toEqual({ quantidade: 2, rotulo: "2\u00a0×\u00a0lata 200 g" });
    expect(item("milho-lata").conta).toBe("conta: 210\u00a0g");
    expect(item("milho-lata").gramasExatas).toBe(210);
  });
  it("pacote: soma entre receitas antes de arredondar (210 g + 100 g = 2 latas, não 3)", () => {
    const milho = itemDe(daSemana("2026-W52"), "milho-lata");
    expect(milho.gramasExatas).toBe(310);
    expect(milho.comprar).toEqual({ quantidade: 2, rotulo: "2\u00a0×\u00a0lata 200 g" });
    expect(milho.origens).toEqual([{ receita: "creme-milho", vezes: 3, gramas: 210 }, { receita: "torta-milho", vezes: 2, gramas: 100 }]);
  });
  it("sem arredondamento, sem conta", () => {
    expect(item("quinoa").comprar).toEqual({ quantidade: 550, rotulo: "550\u00a0g" });
    expect(item("quinoa").conta).toBeUndefined();
  });
  it("valor: kg × preço por kg; pacote × preço", () => {
    expect(item("cevada").valor).toBeCloseTo(1.25 * 30);
    expect(item("milho-lata").valor).toBe(2 * 4.5);
    expect(item("quinoa").valor).toBeCloseTo(0.55 * 40);
  });
  it("valor sai arredondado a centavos", () => {
    const v = itemDe(daSemana("2026-W52"), "fuba").valor; // 0,2 kg × 5
    expect(v).toBe(1);
    for (const i of daSemana("2026-W51")) expect(Math.round(i.valor * 100) / 100).toBe(i.valor);
  });
  it("fim de semana B entra na semana B e não na A", () => {
    expect(ids(daSemana("2026-W51"))).not.toContain("fuba");
    expect(ids(daSemana("2026-W52"))).toContain("fuba");
    expect(itemDe(daSemana("2026-W52"), "cevada").gramasExatas).toBe(1100); // sem o sábado A: 10 porções
  });
  it("a troca pontual da semana vale pra compra", () => {
    const trocada = daSemana("2026-W51", { ancora: { ...ANCORA, trocas: { "2026-W51": "B" } }, ultimaCompra: {} });
    expect(ids(trocada)).toContain("fuba");
    expect(itemDe(trocada, "cevada").gramasExatas).toBe(1100);
  });
  it("rodízio troca o prato a cada semana B", () => {
    // rodízio [torta, wrap]: 2026-W52 torta, 2027-W01 wrap
    expect(ids(daSemana("2026-W52"))).toContain("fuba");
    expect(ids(daSemana("2026-W52"))).not.toContain("tortilha");
    expect(ids(daSemana("2027-W01"))).toContain("tortilha");
    expect(ids(daSemana("2027-W01"))).not.toContain("fuba");
    expect(itemDe(daSemana("2027-W01"), "tortilha").comprar).toEqual({ quantidade: 1, rotulo: "1\u00a0×\u00a0pacote 320 g" });
  });
  it("refeição sem dias na semana não entra", () => expect(ids(daSemana("2026-W51"))).not.toContain("chia"));
  it("origens explicam a soma", () => expect(item("cevada").origens).toEqual([{ receita: "bowl-cevada", vezes: 11, gramas: 1210 }]));
  it("a conta é a soma das origens mostradas: cada origem arredondada, e gramasExatas = Σ origens", () => {
    // Duas receitas de 3 porções com 100 g de chia: 33,3 g por porção em cada uma.
    // Somar antes de arredondar daria 67 g; as origens mostram 33 + 33, então a conta diz 66 g.
    const base = catalogoCompras();
    const pudim2 = { ...base.receitas.find((r) => r.id === "pudim-chia")!, id: "pudim-chia-2", nome: "Pudim 2" };
    const comDois: typeof base = {
      ...base,
      receitas: [...base.receitas, pudim2],
      cardapios: [{ fase: "fase-x", refeicoes: [
        { id: "ceia-a", momento: "sobremesa", dias: [1], porcoes: 1, receita: "pudim-chia" },
        { id: "ceia-b", momento: "sobremesa", dias: [2], porcoes: 1, receita: "pudim-chia-2" },
      ] }],
    };
    const chia = itemDe(comprasDaSemana(comDois, "fase-x", "2026-W51", ctx), "chia");
    expect(chia.origens.map((o) => o.gramas)).toEqual([33, 33]);
    expect(chia.gramasExatas).toBe(66);
    expect(chia.conta).toBe("conta: 66\u00a0g");
    expect(chia.comprar.rotulo).toBe("100\u00a0g");
  });
  it("comida com duraDias entra só quando a reposição vence, 1 unidade e sem conta de gramas", () => {
    const oleo = itemDe(daSemana("2026-W51"), "oleo-girassol");
    expect(oleo.comprar).toEqual({ quantidade: 1, rotulo: "1\u00a0×\u00a0garrafa 900 ml" });
    expect(oleo.gramasExatas).toBeUndefined();
    expect(oleo.conta).toBeUndefined();
    expect(oleo.valor).toBe(9);
    const comprado = { "oleo-girassol": "2026-W51" };
    expect(ids(daSemana("2026-W51", { ancora: ANCORA, ultimaCompra: comprado }))).toContain("oleo-girassol"); // a semana em que comprou
    expect(ids(daSemana("2026-W52", { ancora: ANCORA, ultimaCompra: comprado }))).not.toContain("oleo-girassol"); // 7 dias
    expect(ids(daSemana("2027-W06", { ancora: ANCORA, ultimaCompra: comprado }))).not.toContain("oleo-girassol"); // 56 dias < 60
    expect(ids(daSemana("2027-W07", { ancora: ANCORA, ultimaCompra: comprado }))).toContain("oleo-girassol"); // 63 dias ≥ 60
  });
  it("fase sem cardápio: nenhum item de comida", () => expect(comprasDaSemana(c, "fase-y", "2026-W51", ctx)).toEqual([]));
  it("fase que não existe: nada", () => expect(comprasDaSemana(c, "fase-z", "2026-W51", ctx)).toEqual([]));
});
