import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo/validar";
import { totaisDoDia } from "@/catalogo/cardapio";
import { grupoDoIngrediente, nomeDoAlimento, trocasDoIngrediente, type LimitesDeTroca } from "@/catalogo/trocas";
import type { Catalogo, GrupoDeTroca } from "@/catalogo/tipos";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";
import { camada } from "@/lista/camadas";
import { buscar } from "@/lista/busca";
import { baseLista } from "./base";

// Motor: só ids do perfil de exemplo (`prato` é o atributo de comida dele). A sopa rende 2 com 200 g de lentilha e
// 40 g de aveia; ela come 1 porção no almoço e 1 no jantar (600 kcal, 40 g no dia útil).
const SEGUNDA = "2026-12-14";

function grupo(): GrupoDeTroca {
  return {
    id: "graos", nome: "Grãos", macro: "proteina", porcao: { kcal: 100, macro: 8 }, tolerancia: { kcal: 0.1, macro: 0.1 },
    alimentos: [
      { produto: "lentilha", gramas: 50, kcal: 100, proteina: 8, carboidrato: 15 },
      { nome: "Grão-de-bico", pronto: { fator: 2, estado: "cozido" }, gramas: 40, kcal: 105, proteina: 8.5, carboidrato: 16 },
      { nome: "Ervilha seca", gramas: 45, kcal: 95, proteina: 7.5, carboidrato: 17 },
    ],
  };
}

function comTrocas(): Catalogo {
  const c = baseLista();
  c.areas[0].secoes.push("trocas");
  c.trocas = [grupo()];
  return c;
}

const erros = (mexer: (c: Catalogo) => void) => {
  const c = comTrocas();
  mexer(c);
  return validarCatalogo(c);
};

describe("validarTrocas", () => {
  it("grupo válido não tem erro; catálogo sem trocas também não", () => {
    expect(validarCatalogo(comTrocas())).toEqual([]);
    expect(validarCatalogo(baseLista())).toEqual([]);
  });

  it("grupo sem alimento, e com um só", () => {
    expect(erros((c) => (c.trocas![0].alimentos = []))).toContain('Troca "graos": sem alimento');
    expect(erros((c) => (c.trocas![0].alimentos = c.trocas![0].alimentos.slice(0, 1)))).toContain('Troca "graos": um alimento só não tem por que trocar');
  });

  it("alimento repetido no grupo (pelo produto ou pelo nome)", () => {
    expect(erros((c) => c.trocas![0].alimentos.push({ ...c.trocas![0].alimentos[2] }))).toContain('Troca "graos": "Ervilha seca" repetido');
    expect(erros((c) => c.trocas![0].alimentos.push({ ...c.trocas![0].alimentos[0] }))).toContain('Troca "graos": "lentilha" repetido');
  });

  it("o mesmo produto em dois grupos", () => {
    expect(erros((c) => c.trocas!.push({ ...grupo(), id: "outro" }))).toContain('Troca: produto "lentilha" em mais de um grupo');
  });

  it("grama ≤ 0 ou que não é número", () => {
    expect(erros((c) => (c.trocas![0].alimentos[1].gramas = 0))).toContain('Troca "graos": "Grão-de-bico": gramas inválidas (0)');
    expect(erros((c) => (c.trocas![0].alimentos[1].gramas = Number.NaN))).toContain('Troca "graos": "Grão-de-bico": gramas inválidas (NaN)');
  });

  it("equivalência fora da tolerância, nas kcal e no macro do grupo", () => {
    const e = erros((c) => {
      c.trocas![0].alimentos[2].kcal = 120; // +20%
      c.trocas![0].alimentos[2].proteina = 6; // −25%
    });
    expect(e).toContain('Troca "graos": "Ervilha seca": fora da equivalência nas kcal (20% > 10%)');
    expect(e).toContain('Troca "graos": "Ervilha seca": fora da equivalência no macro (25% > 10%)');
    // Num grupo de carboidrato, o macro é o carboidrato: a proteína baixa não conta.
    const carbo = erros((c) => {
      c.trocas![0].macro = "carboidrato";
      c.trocas![0].porcao.macro = 16;
      c.trocas![0].alimentos[2].proteina = 1;
    });
    expect(carbo.filter((x) => x.includes("equivalência"))).toEqual([]);
  });

  it("porção, tolerância e macro inválidos", () => {
    expect(erros((c) => (c.trocas![0].porcao.kcal = 0))).toContain('Troca "graos": porção inválida');
    expect(erros((c) => (c.trocas![0].tolerancia.kcal = 1))).toContain('Troca "graos": tolerância inválida (entre 0 e 1)');
    expect(erros((c) => ((c.trocas![0] as { macro: string }).macro = "gordura"))).toContain('Troca "graos": macro "gordura" inválido');
  });

  it("produto que não existe, que não é comida, ou com nome/pronto próprios", () => {
    expect(erros((c) => (c.trocas![0].alimentos[0].produto = "x"))).toContain('Troca "graos": produto "x" não existe');
    expect(erros((c) => (c.trocas![0].alimentos[0].produto = "locao"))).toContain('Troca "graos": "locao" não é produto de comida');
    expect(erros((c) => (c.trocas![0].alimentos[0].nome = "Lentilha"))).toContain('Troca "graos": "lentilha" com produto não leva nome nem pronto');
  });

  it("alimento sem produto e sem nome; pronto inválido; foraDe que não existe", () => {
    expect(erros((c) => (c.trocas![0].alimentos[2].nome = " "))).toContain('Troca "graos": alimento sem produto e sem nome');
    expect(erros((c) => (c.trocas![0].alimentos[1].pronto = { fator: 0, estado: "cozido" }))).toContain('Troca "graos": "Grão-de-bico": pronto inválido');
    expect(erros((c) => (c.trocas![0].foraDe = ["x"]))).toContain('Troca "graos": foraDe "x" não existe');
  });

  it("nome que expõe e grupo sem área que mostre", () => {
    expect(erros((c) => (c.trocas![0].nome = "Grãos segredo"))).toContain('Troca "graos": nome visível expõe ("Grãos segredo")');
    expect(erros((c) => (c.areas[0].secoes = c.areas[0].secoes.filter((s) => s !== "trocas")))).toContain("Troca: nenhuma área mostra as trocas");
  });

  it("id de grupo duplicado", () => {
    expect(erros((c) => c.trocas!.push({ ...grupo(), alimentos: grupo().alimentos.slice(1) }))).toContain('Id duplicado: "graos"');
  });
});

describe("validarPerfil: metas.trocas", () => {
  it("fase que não existe e piso inválido", () => {
    const p = { ...PERFIL, metas: { ...PERFIL.metas, trocas: { proteinaMin: 0, kcalMax: { "nao-existe": 2000 } } } };
    const e = validarPerfil(p);
    expect(e).toContain("Perfil: metas.trocas.proteinaMin inválido (0)");
    expect(e).toContain('Perfil: metas.trocas.kcalMax cita a fase "nao-existe", que não existe');
  });
});

describe("trocasDoIngrediente", () => {
  const c = comTrocas();
  const sopa = c.receitas[0];
  const dia = totaisDoDia(c, "etapa-um", SEGUNDA, ANCORA_PADRAO);
  const folgado: LimitesDeTroca = { proteinaMin: 30, kcalMax: { "etapa-um": 1000 } };

  it("o dia do exemplo: 600 kcal e 40 g", () => expect(dia).toMatchObject({ kcal: 600, proteina: 40 }));

  it("o grupo do ingrediente vem pelo produto; quem não está em grupo não troca", () => {
    expect(grupoDoIngrediente(c, "sopa", "lentilha")?.grupo.id).toBe("graos");
    expect(grupoDoIngrediente(c, "sopa", "aveia")).toBeUndefined();
    expect(trocasDoIngrediente(c, folgado, "etapa-um", dia, sopa, "aveia", 1)).toEqual([]);
  });

  it("cada outro alimento do grupo, com o fator das gramas e o dia que fica", () => {
    const op = trocasDoIngrediente(c, folgado, "etapa-um", dia, sopa, "lentilha", 1);
    expect(op.map((o) => o.nome)).toEqual(["Grão-de-bico", "Ervilha seca"]);
    // 1 porção da sopa = 100 g de lentilha = 2 porções do grupo.
    expect(op[0].fator).toBeCloseTo(40 / 50);
    expect(op[0].kcalDia).toBeCloseTo(600 + 2 * 5);
    expect(op[0].proteinaDia).toBeCloseTo(40 + 2 * 0.5);
    expect(op[1].kcalDia).toBeCloseTo(600 - 2 * 5);
    expect(op[1].proteinaDia).toBeCloseTo(40 - 2 * 0.5);
  });

  it("a troca que quebra o dia (proteína abaixo do piso ou kcal acima do teto) não é oferecida", () => {
    const nomes = (l: LimitesDeTroca) => trocasDoIngrediente(c, l, "etapa-um", dia, sopa, "lentilha", 1).map((o) => o.nome);
    expect(nomes({ proteinaMin: 40, kcalMax: { "etapa-um": 1000 } })).toEqual(["Grão-de-bico"]); // a ervilha tira 1 g
    expect(nomes({ proteinaMin: 30, kcalMax: { "etapa-um": 600 } })).toEqual(["Ervilha seca"]); // o grão põe 10 kcal
  });

  it("dia já fora de um limite: a troca que não piora aquele lado continua (comparação pelo delta)", () => {
    const abaixo = { kcal: 600, proteina: 25 }; // já abaixo do piso de 30
    const nomesAbaixo = trocasDoIngrediente(c, folgado, "etapa-um", abaixo, sopa, "lentilha", 1).map((o) => o.nome);
    expect(nomesAbaixo).toEqual(["Grão-de-bico"]); // sobe a proteína; a ervilha, que tira, some
    const acima = { kcal: 1100, proteina: 40 }; // já acima do teto de 1.000
    const nomesAcima = trocasDoIngrediente(c, folgado, "etapa-um", acima, sopa, "lentilha", 1).map((o) => o.nome);
    expect(nomesAcima).toEqual(["Ervilha seca"]); // desce as kcal; o grão, que sobe, some
  });

  it("o mesmo produto em duas linhas da receita é recusado pelo validador (a troca conta um ingrediente só)", () => {
    expect(erros((k) => k.receitas[0].ingredientes.push({ produto: "lentilha", gramas: 20 }))).toContain('Receita "sopa": "lentilha" repetido');
  });

  it("nota vazia ou que expõe", () => {
    expect(erros((k) => (k.trocas![0].nota = " "))).toContain('Troca "graos": nota vazia ou que expõe');
    expect(erros((k) => (k.trocas![0].nota = "Pese o segredo."))).toContain('Troca "graos": nota vazia ou que expõe');
  });

  it("sem limites, ou fase sem teto, nada sai", () => {
    expect(trocasDoIngrediente(c, undefined, "etapa-um", dia, sopa, "lentilha", 1)).toEqual([]);
    expect(trocasDoIngrediente(c, { proteinaMin: 30, kcalMax: {} }, "etapa-um", dia, sopa, "lentilha", 1)).toEqual([]);
  });

  it("receita no foraDe do grupo não troca", () => {
    const k = comTrocas();
    k.trocas![0].foraDe = ["sopa"];
    expect(grupoDoIngrediente(k, "sopa", "lentilha")).toBeUndefined();
    expect(trocasDoIngrediente(k, folgado, "etapa-um", dia, k.receitas[0], "lentilha", 1)).toEqual([]);
  });

  it("o nome do alimento com produto é o do produto", () => {
    expect(nomeDoAlimento(c, c.trocas![0].alimentos[0])).toBe("Lentilha");
  });
});

describe("as listas na Lista e na busca", () => {
  const c = comTrocas();
  const semana = "2026-W51";

  it("a seção Trocas lista os grupos e abre o grupo", () => {
    expect(camada(c, ["cozinha", "etapa-um", "trocas"], semana, ANCORA_PADRAO)).toMatchObject({
      tipo: "lista", titulo: "Trocas", entradas: [{ rotulo: "Grãos", resumo: "3 alimentos", rota: "/lista/cozinha/etapa-um/trocas/graos" }],
    });
    expect(camada(c, ["cozinha", "etapa-um", "trocas", "graos"], semana, ANCORA_PADRAO)).toMatchObject({
      tipo: "trocas", titulo: "Grãos", voltar: "/lista/cozinha/etapa-um/trocas", voltarRotulo: "Trocas",
    });
    expect(camada(c, ["cozinha", "etapa-um", "trocas", "x"], semana, ANCORA_PADRAO)).toBeNull();
  });

  it("a busca acha o grupo pelo nome e por um alimento dele, e leva à camada", () => {
    const porNome = buscar(c, "graos", "etapa-um");
    expect(porNome).toContainEqual({ tipo: "troca", id: "graos", titulo: "Grãos", rota: "/lista/cozinha/etapa-um/trocas/graos" });
    expect(buscar(c, "ervilha", "etapa-um").map((r) => r.id)).toEqual(["graos"]);
  });

  it("sem área com a seção, a busca não mostra a troca", () => {
    const k = comTrocas();
    k.areas[0].secoes = k.areas[0].secoes.filter((s) => s !== "trocas");
    expect(buscar(k, "ervilha", "etapa-um")).toEqual([]);
  });
});
