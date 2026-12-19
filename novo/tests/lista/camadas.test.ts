import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Catalogo } from "@/catalogo/tipos";
import { camada, type Camada } from "@/lista/camadas";
import { ANCORA_PADRAO } from "@/rotina/fim-de-semana";

// Motor: só o perfil de exemplo (áreas Corpo, Cozinha e Cuidados; treinos e cardápio só na etapa um).
// Os mesmos caminhos com o conteúdo dela estão em tests/perfil/lista-telas.test.tsx.
const c = CATALOGO;
const a = ANCORA_PADRAO; // W51 é A
const W51 = "2026-W51";
const W52 = "2026-W52";
const s = W51;

function doTipo<T extends Camada["tipo"]>(k: Camada | null, tipo: T): Extract<Camada, { tipo: T }> {
  expect(k?.tipo).toBe(tipo);
  return k as Extract<Camada, { tipo: T }>;
}
const rotulos = (k: Camada | null) => doTipo(k, "lista").entradas.map((e) => e.rotulo);

describe("camada: a escada e o voltar", () => {
  it("Corpo → Etapa um → Rotina → Quinta, com voltar subindo um nível por vez", () => {
    expect(camada(c, ["corpo"], s, a)).toMatchObject({ tipo: "lista", titulo: "Corpo", voltar: "/lista", voltarRotulo: "Lista" });
    expect(camada(c, ["corpo", "etapa-um"], s, a)).toMatchObject({ titulo: "Etapa um", voltar: "/lista/corpo", voltarRotulo: "Corpo" });
    expect(camada(c, ["corpo", "etapa-um", "treino"], s, a)).toMatchObject({
      titulo: "Rotina", voltar: "/lista/corpo/etapa-um", voltarRotulo: "Etapa um",
    });
    const quinta = doTipo(camada(c, ["corpo", "etapa-um", "treino", "quinta"], s, a), "treino-dia");
    expect(quinta).toMatchObject({ titulo: "Quinta", voltar: "/lista/corpo/etapa-um/treino", voltarRotulo: "Rotina" });
    expect(quinta.treino.id).toBe("tronco-qui");
  });

  it("[área] lista as fases com algum atributo da área, com a rota e a cor da área", () => {
    const k = doTipo(camada(c, ["cozinha"], s, a), "lista");
    expect(k.entradas.map((e) => e.rota)).toEqual(c.fases.map((f) => `/lista/cozinha/${f.id}`));
    expect(k.entradas.map((e) => e.rotulo)).toEqual(c.fases.map((f) => f.nome));
    expect(k.entradas[0]).toMatchObject({ resumo: "Fase 1", cor: "musgo" });
  });

  it("[área] sem atributo nem treino em fase nenhuma fica sem entradas (a tela mostra o vazio)", () => {
    const vazia: Catalogo = {
      ...c,
      areas: [...c.areas, { id: "parada", nome: "Parada", resumo: "nada ainda", cor: "musgo", atributos: [], secoes: ["rotina"] }],
    };
    expect(camada(vazia, ["parada"], s, a)).toMatchObject({ tipo: "lista", titulo: "Parada", entradas: [] });
  });

  it("[área com treino] também lista a fase que só tem treino", () => {
    const soTreino: Catalogo = {
      ...c,
      fases: c.fases.map((f) => (f.id === "etapa-dois" ? { ...f, atributos: ["ritmo"] } : f)),
      treinos: [...c.treinos, { ...c.treinos[0], id: "extra", fase: "etapa-dois" }],
    };
    expect(rotulos(camada(soTreino, ["corpo"], s, a))).toContain("Etapa dois");
    const semTreino: Catalogo = { ...soTreino, treinos: c.treinos };
    expect(rotulos(camada(semTreino, ["corpo"], s, a))).not.toContain("Etapa dois");
  });

  it("[área, fase] lista as seções da área, na ordem dela e com o rótulo de cada uma", () => {
    const k = doTipo(camada(c, ["cuidados", "etapa-um"], s, a), "lista");
    expect(k.entradas.map((e) => e.rotulo)).toEqual(["Rotina", "Produtos", "Guias", "Mural"]);
    expect(k.entradas.map((e) => e.rota)).toEqual(["rotina", "produtos", "guias", "mural"].map((x) => `/lista/cuidados/etapa-um/${x}`));
    expect(rotulos(camada(c, ["cozinha", "etapa-um"], s, a))).toEqual(["Cardápio", "Receitas", "Produtos"]);
    expect(rotulos(camada(c, ["corpo", "etapa-um"], s, a))).toEqual(["Rotina"]);
  });
});

describe("camada: treino", () => {
  it("dias com treino da fase, de segunda a domingo, com o nome do treino no resumo e o slug do dia na rota", () => {
    const k = doTipo(camada(c, ["corpo", "etapa-um", "treino"], s, a), "lista");
    expect(k.entradas.map((e) => e.rotulo)).toEqual(["Segunda", "Terça", "Quarta", "Quinta", "Sexta"]);
    expect(k.entradas[1]).toMatchObject({ resumo: "Tronco A (ter)", rota: "/lista/corpo/etapa-um/treino/terca" });
  });

  it("fase sem treino fica sem entradas, e o dia sem treino é null", () => {
    expect(camada(c, ["corpo", "etapa-dois", "treino"], s, a)).toMatchObject({ tipo: "lista", entradas: [] });
    expect(camada(c, ["corpo", "etapa-um", "treino", "sabado"], s, a)).toBeNull();
    expect(camada(c, ["corpo", "etapa-dois", "treino", "segunda"], s, a)).toBeNull();
  });
});

describe("camada: cardápio", () => {
  it("os 7 dias, de segunda a domingo, com quantas refeições o dia tem nesta semana", () => {
    const k = doTipo(camada(c, ["cozinha", "etapa-um", "cardapio"], s, a), "lista");
    expect(k.entradas.map((e) => e.rotulo)).toEqual(["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]);
    expect(k.entradas.map((e) => e.resumo)).toEqual([
      "2 refeições", "2 refeições", "2 refeições", "2 refeições", "1 refeição", "1 refeição", "1 refeição",
    ]);
    expect(k.entradas[5].rota).toBe("/lista/cozinha/etapa-um/cardapio/sabado");
  });

  it("cardápio de sábado mostra a variante da semana", () => {
    const b = doTipo(camada(c, ["cozinha", "etapa-um", "cardapio", "sabado"], W52, a), "cardapio-dia");
    expect(b.variante).toBe("B");
    expect(b.refeicoes.map((r) => [r.momento, r.receita.id, r.porcoes])).toEqual([["jantar", "panqueca-aveia", 2]]);
    const aa = doTipo(camada(c, ["cozinha", "etapa-um", "cardapio", "sabado"], W51, a), "cardapio-dia");
    expect(aa.variante).toBe("A");
    expect(aa.refeicoes.map((r) => [r.momento, r.receita.id, r.porcoes])).toEqual([["jantar", "sopa-lentilha", 1]]);
    expect(aa).toMatchObject({ titulo: "Sábado", voltar: "/lista/cozinha/etapa-um/cardapio", voltarRotulo: "Cardápio" });
  });

  it("a troca pontual da semana vale no cardápio do dia", () => {
    const trocada = { ...a, trocas: { [W51]: "B" as const } };
    expect(doTipo(camada(c, ["cozinha", "etapa-um", "cardapio", "sabado"], W51, trocada), "cardapio-dia").variante).toBe("B");
  });

  it("cardápio de sexta não tem jantar, e dia útil não tem variante", () => {
    const sexta = doTipo(camada(c, ["cozinha", "etapa-um", "cardapio", "sexta"], s, a), "cardapio-dia");
    expect(sexta.refeicoes.map((r) => r.momento)).toEqual(["almoco"]);
    expect(sexta.variante).toBeUndefined();
  });

  it("as refeições do dia saem na ordem do dia (almoço antes do jantar)", () => {
    const segunda = doTipo(camada(c, ["cozinha", "etapa-um", "cardapio", "segunda"], s, a), "cardapio-dia");
    expect(segunda.refeicoes.map((r) => r.momento)).toEqual(["almoco", "jantar"]);
  });

  it("fase sem cardápio: a seção fica sem entradas e o dia não existe (\"Não achei isso.\")", () => {
    expect(c.cardapios.some((k) => k.fase === "etapa-dois")).toBe(false);
    expect(camada(c, ["cozinha", "etapa-dois", "cardapio"], s, a)).toMatchObject({ tipo: "lista", entradas: [] });
    expect(camada(c, ["cozinha", "etapa-dois", "cardapio", "segunda"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-dois", "cardapio", "sabado"], s, a)).toBeNull();
  });
});

describe("camada: receitas, rotina, produtos e mural", () => {
  it("receitas do cardápio da fase, rodízio incluído, em ordem alfabética", () => {
    const k = doTipo(camada(c, ["cozinha", "etapa-um", "receitas"], s, a), "lista");
    expect(k.entradas.map((e) => e.rotulo)).toEqual(["Panqueca de aveia", "Sopa de lentilha"]);
    expect(k.entradas[0]).toMatchObject({ resumo: "Rende 1 porção", rota: "/lista/cozinha/etapa-um/receitas/panqueca-aveia" });
    expect(k.entradas[1].resumo).toBe("Rende 2 porções");
    const r = doTipo(camada(c, ["cozinha", "etapa-um", "receitas", "sopa-lentilha"], s, a), "receita");
    expect(r).toMatchObject({ titulo: "Sopa de lentilha", voltarRotulo: "Receitas" });
    expect(r.receita.id).toBe("sopa-lentilha");
    expect(camada(c, ["cozinha", "etapa-dois", "receitas", "sopa-lentilha"], s, a)).toBeNull();
  });

  it("rotina: itens da fase cujo atributo é da área, com a rota de cada item e a cor do atributo", () => {
    const k = doTipo(camada(c, ["cuidados", "etapa-um", "rotina"], s, a), "lista");
    const daFase = new Set(c.fases.find((f) => f.id === "etapa-um")!.itens);
    const nomes = c.itens.filter((i) => daFase.has(i.id) && ["ritmo", "jogo"].includes(i.atributo)).map((i) => i.nome);
    expect(k.entradas.map((e) => e.rotulo)).toEqual(nomes);
    expect(k.entradas[0]).toMatchObject({ rotulo: "Alongar cedo", rota: "/item/alongar-cedo", cor: "ardosia" });
  });

  it("rotina: item de treino abre a sessão", () => {
    const comRotina: Catalogo = { ...c, areas: c.areas.map((x) => (x.id === "corpo" ? { ...x, secoes: ["treino", "rotina"] } : x)) };
    const k = doTipo(camada(comRotina, ["corpo", "etapa-um", "rotina"], s, a), "lista");
    expect(k.entradas).toContainEqual(expect.objectContaining({ rotulo: "Treino · Tronco B", rota: "/treino/tronco-qui" }));
  });

  it("produtos dos atributos da área; o produto abre em qualquer fase e diz onde é usado", () => {
    expect(rotulos(camada(c, ["cuidados", "etapa-um", "produtos"], s, a))).toEqual(["Loção", "Esfoliante", "Dado de mesa"]);
    expect(rotulos(camada(c, ["cozinha", "etapa-um", "produtos"], s, a))).toEqual(["Lentilha", "Aveia em flocos"]);
    for (const f of c.fases) expect(camada(c, ["cuidados", f.id, "produtos", "locao"], s, a), f.id).not.toBeNull();
    // "jogo" não é atributo da etapa um, e o dado abre nela mesmo assim (a busca monta a rota com a fase atual).
    expect(c.fases[0].atributos).not.toContain("jogo");
    expect(camada(c, ["cuidados", "etapa-um", "produtos", "dado"], s, a)).not.toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "produtos", "locao"], s, a)).toBeNull();
  });

  it("produto de comida lista as receitas que o usam", () => {
    const aveia = doTipo(camada(c, ["cozinha", "etapa-um", "produtos", "aveia"], s, a), "produto");
    expect(aveia).toMatchObject({ titulo: "Aveia em flocos", voltarRotulo: "Produtos" });
    expect(aveia.usadoEm.map((r) => r.id)).toEqual(["panqueca-aveia", "sopa-lentilha"]);
    expect(doTipo(camada(c, ["cozinha", "etapa-um", "produtos", "lentilha"], s, a), "produto").usadoEm.map((r) => r.id)).toEqual([
      "sopa-lentilha",
    ]);
    expect(doTipo(camada(c, ["cuidados", "etapa-um", "produtos", "locao"], s, a), "produto").usadoEm).toEqual([]);
  });

  it("mural: os murais da área e cada um aberto", () => {
    const k = doTipo(camada(c, ["cuidados", "etapa-um", "mural"], s, a), "lista");
    expect(k.entradas).toEqual([expect.objectContaining({ rotulo: "Ideias", resumo: "2 pinos", rota: "/lista/cuidados/etapa-um/mural/mural-ideias" })]);
    const m = doTipo(camada(c, ["cuidados", "etapa-um", "mural", "mural-ideias"], s, a), "mural");
    expect(m).toMatchObject({ titulo: "Ideias", voltarRotulo: "Mural" });
    expect(m.mural.pinos.map((p) => p.id)).toEqual(["ideia-cor", "ideia-texto"]);
  });
});

describe("camada: o que não existe", () => {
  it("segmento desconhecido devolve null", () => {
    expect(camada(c, [], s, a)).toBeNull();
    expect(camada(c, ["xyz"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-nove"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "cardapio", "feriado"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "receitas", "bolo"], s, a)).toBeNull();
    expect(camada(c, ["cuidados", "etapa-um", "mural", "outro"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "receitas", "sopa-lentilha", "mais"], s, a)).toBeNull();
    expect(camada(c, ["cozinha", "etapa-um", "xyz"], s, a)).toBeNull();
  });

  it("seção que a área não tem devolve null", () => {
    expect(camada(c, ["cuidados", "etapa-um", "treino"], s, a)).toBeNull();
    expect(camada(c, ["corpo", "etapa-um", "cardapio"], s, a)).toBeNull();
    expect(camada(c, ["corpo", "etapa-um", "produtos", "lentilha"], s, a)).toBeNull();
  });
});
