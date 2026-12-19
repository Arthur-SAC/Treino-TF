import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { totaisDoDia } from "@/catalogo/cardapio";
import type { Catalogo } from "@/catalogo/tipos";
import { camada } from "@/lista/camadas";
import { comprasDaSemana, porcoesDaOrigem, type ContextoCompras, type ItemCompra } from "@/lista/compras";
import { varianteFimDeSemana, type AncoraFimDeSemana } from "@/rotina/fim-de-semana";

// E6, Task 6b (G21/G22 e a porção do casal da E5). Motor: o perfil de exemplo, fase "etapa-um".
// - "esfoliante" (atributo "ritmo", 3 níveis) só entra na compra a partir do nível 2;
// - "janta-junto" (jantar do sábado B, 2 porções dela) compra 1 porção a mais pra outra pessoa.
const c = CATALOGO;
const FASE = "etapa-um";
const ANCORA: AncoraFimDeSemana = { referenciaA: "2026-W51", trocas: {} };
const SEMANA_B = "2026-W52";
const SABADO_B = "2026-12-26";
const ids = (itens: ItemCompra[]) => itens.map((i) => i.produto);
const compras = (extra: Partial<ContextoCompras> = {}, cat: Catalogo = c, semana = "2026-W51") =>
  comprasDaSemana(cat, FASE, semana, { ancora: ANCORA, ultimaCompra: {}, ...extra });
const nivelMaximo = Object.fromEntries(c.atributos.map((a) => [a.id, a.niveis.length]));

describe("comprasDaSemana: produto por nível", () => {
  it("produto com nivelMin 2 não entra na compra com o atributo no nível 1 e entra no nível 2", () => {
    expect(c.produtos.find((p) => p.id === "esfoliante")).toMatchObject({ atributo: "ritmo", nivelMin: 2 });
    expect(ids(compras({ niveis: { ritmo: 1 } }))).not.toContain("esfoliante");
    expect(ids(compras({ niveis: { ritmo: 2 } }))).toContain("esfoliante");
    expect(ids(compras({ niveis: { ritmo: 3 } }))).toContain("esfoliante");
    // atributo sem nível no mapa = nível 1
    expect(ids(compras({ niveis: {} }))).not.toContain("esfoliante");
  });

  it("o nível só filtra quem tem nivelMin: o resto da lista não muda", () => {
    const semNivel = compras({ niveis: { ritmo: 1 } });
    expect(semNivel).toEqual(compras().filter((i) => i.produto !== "esfoliante"));
    expect(ids(semNivel)).toContain("locao"); // mesmo atributo, sem nivelMin
  });

  it("sem niveis no contexto, comprasDaSemana igual à da E5", () => {
    // E5: ninguém é filtrado por nível (o esfoliante entra como qualquer cuidado da fase)
    expect(compras()).toEqual(compras({ niveis: nivelMaximo }));
    expect(ids(compras())).toContain("esfoliante");
  });
});

describe("comprasDaSemana: porção do casal", () => {
  it("o sábado B do exemplo é o do jantar a dois", () => {
    expect(varianteFimDeSemana(SEMANA_B, ANCORA)).toBe("B");
    expect(c.cardapios[0].refeicoes.find((r) => r.id === "janta-junto")).toMatchObject({ porcoes: 2, porcoesCasal: 1, fimDeSemana: "B" });
  });

  it("porcoesCasal entra nas gramas da compra e não nas kcal/proteína do dia", () => {
    // Só a panqueca no jantar a dois: a aveia dela vem só dessa refeição na semana B.
    const so = (casal: number | undefined): Catalogo => {
      const x = structuredClone(c);
      const r = x.cardapios[0].refeicoes.find((f) => f.id === "janta-junto")!;
      r.receita = "panqueca-aveia";
      delete r.rodizio;
      if (casal === undefined) delete r.porcoesCasal;
      else r.porcoesCasal = casal;
      return x;
    };
    const origem = (cat: Catalogo) => compras({}, cat, SEMANA_B).find((i) => i.produto === "aveia")!.origens.find((o) => o.receita === "panqueca-aveia");
    // panqueca: 60 g de aveia, rende 1 porção → 2 dela + 1 do casal = 180 g. A origem separa as porções dela das da
    // casa (Task 26): "3 porções" quando ela come 2 confundia.
    expect(origem(so(undefined))).toEqual({ receita: "panqueca-aveia", vezes: 2, gramas: 120 });
    expect(origem(so(1))).toEqual({ receita: "panqueca-aveia", vezes: 2, daCasa: 1, gramas: 180 });
    expect(origem(so(2))).toEqual({ receita: "panqueca-aveia", vezes: 2, daCasa: 2, gramas: 240 });
    expect(porcoesDaOrigem(origem(so(1))!)).toBe("2\u00a0porções + 1\u00a0da casa");
    expect(porcoesDaOrigem(origem(so(undefined))!)).toBe("2\u00a0porções");
    // o dia dela continua com as 2 porções
    expect(totaisDoDia(so(1), FASE, SABADO_B, ANCORA)).toEqual(totaisDoDia(so(undefined), FASE, SABADO_B, ANCORA));
    expect(totaisDoDia(so(1), FASE, SABADO_B, ANCORA).kcal).toBe(2 * c.receitas.find((r) => r.id === "panqueca-aveia")!.kcalPorcao);
  });

  it("na semana A o jantar a dois não existe, e a compra não muda", () => {
    const x = structuredClone(c);
    delete x.cardapios[0].refeicoes.find((f) => f.id === "janta-junto")!.porcoesCasal;
    expect(compras({}, c, "2026-W51")).toEqual(compras({}, x, "2026-W51"));
    expect(compras({}, c, SEMANA_B)).not.toEqual(compras({}, x, SEMANA_B));
  });
});

describe("camada de produtos com nível", () => {
  const produtos = (niveis?: Record<string, number>) => {
    const k = camada(c, ["cuidados", FASE, "produtos"], SEMANA_B, ANCORA, niveis);
    if (k?.tipo !== "lista") throw new Error("camada de produtos não é lista");
    return k.entradas;
  };

  it("camada de produtos mostra 'A partir do nível 2' no produto acima do nível", () => {
    expect(produtos({ ritmo: 1 }).find((e) => e.rotulo === "Esfoliante")).toMatchObject({ resumo: "A partir do nível 2" });
    expect(produtos({ ritmo: 1 }).find((e) => e.rotulo === "Loção")?.resumo).toBeUndefined();
  });

  it("no nível, a linha diz que já entra na compra; sem os níveis, fica reservada; e continua na lista e abrindo", () => {
    // Task 26: no nível a linha não some (a lista não encolhe quando o nível carrega).
    expect(produtos({ ritmo: 2 }).find((e) => e.rotulo === "Esfoliante")?.resumo).toBe("Na compra desde o nível 2");
    expect(produtos().find((e) => e.rotulo === "Esfoliante")?.resumo).toBeUndefined();
    // sem os níveis ainda: a linha do aviso fica reservada só no produto de nível mínimo
    expect(produtos().find((e) => e.rotulo === "Esfoliante")?.reservaResumo).toBe(true);
    expect(produtos().find((e) => e.rotulo === "Loção")?.reservaResumo).toBeUndefined();
    expect(produtos({ ritmo: 1 }).find((e) => e.rotulo === "Esfoliante")?.reservaResumo).toBeUndefined();
    expect(camada(c, ["cuidados", FASE, "produtos", "esfoliante"], SEMANA_B, ANCORA, { ritmo: 1 })).toMatchObject({ tipo: "produto", titulo: "Esfoliante" });
  });
});
