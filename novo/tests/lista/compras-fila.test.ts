import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Catalogo } from "@/catalogo/tipos";
import { comprasDaSemana, type ItemCompra } from "@/lista/compras";
import type { AncoraFimDeSemana } from "@/rotina/fim-de-semana";

// Fila de compra (correção do objetivo, 2026-12-21): `Produto.depoisDe` reparte uma verba mês a mês. O produto só entra
// na compra quando todos os de `depoisDe` já foram comprados num mês ANTERIOR ao da semana (o mês de uma semana é o da
// segunda-feira). Motor com o perfil de exemplo: "esfoliante" espera a "locao".
const FASE = "etapa-um";
const ANCORA: AncoraFimDeSemana = { referenciaA: "2026-W51", trocas: {} };
const ids = (itens: ItemCompra[]) => itens.map((i) => i.produto);
const comFila = (): Catalogo => {
  const c = structuredClone(CATALOGO);
  c.produtos.find((p) => p.id === "esfoliante")!.depoisDe = ["locao"];
  return c;
};
const compras = (ultimaCompra: Record<string, string>, semana = "2026-W51", c = comFila()) =>
  ids(comprasDaSemana(c, FASE, semana, { ancora: ANCORA, ultimaCompra }));

describe("comprasDaSemana: fila de compra (depoisDe)", () => {
  it("sem o anterior comprado, o produto da fila não entra; o anterior entra", () => {
    expect(compras({})).toContain("locao");
    expect(compras({})).not.toContain("esfoliante");
  });

  it("anterior comprado no mesmo mês (nesta semana ou numa anterior do mês) ainda segura a fila", () => {
    expect(compras({ locao: "2026-W51" })).not.toContain("esfoliante"); // W51 = 14/12
    expect(compras({ locao: "2026-W50" })).not.toContain("esfoliante"); // W50 = 07/12, mesmo mês
  });

  it("anterior comprado num mês anterior libera o produto", () => {
    expect(compras({ locao: "2026-W48" })).toContain("esfoliante"); // W48 = 23/11
    expect(compras({ locao: "2026-W49" })).toContain("esfoliante"); // W49 começa em 30/11: conta em novembro
  });

  it("com vários anteriores, espera todos", () => {
    const c = structuredClone(CATALOGO);
    c.produtos.find((p) => p.id === "esfoliante")!.depoisDe = ["locao", "dado"];
    c.fases.find((f) => f.id === FASE)!.atributos.push("jogo");
    expect(compras({ locao: "2026-W48" }, "2026-W51", c)).not.toContain("esfoliante");
    expect(compras({ locao: "2026-W48", dado: "2026-W51" }, "2026-W51", c)).not.toContain("esfoliante");
    expect(compras({ locao: "2026-W48", dado: "2026-W47" }, "2026-W51", c)).toContain("esfoliante");
  });

  it("a reposição do anterior neste mês não trava a fila de novo: vale a primeira compra", () => {
    // a loção (dura 30 dias) foi comprada em novembro e reposta nesta semana: a última compra é deste mês
    const itens = comprasDaSemana(comFila(), FASE, "2026-W51", {
      ancora: ANCORA, ultimaCompra: { locao: "2026-W51" }, primeiraCompra: { locao: "2026-W47" },
    });
    expect(ids(itens)).toContain("esfoliante");
  });

  it("sem depoisDe, nada muda", () => {
    expect(compras({}, "2026-W51", CATALOGO)).toContain("esfoliante");
  });
});
