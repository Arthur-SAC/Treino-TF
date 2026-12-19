import { paraMarkdown } from "@/catalogo/revisao";
import type { Fatia } from "@/catalogo/juntar";
import type { Catalogo } from "@/catalogo/tipos";
import { base, baseComTreino, baseLista } from "./base";

// Motor: o catálogo de exemplo e uma área de nome inventado ("area-x"); o motor nunca vê os nomes de área dela (G1).

const AREA = "area-x";

/** A Lista do exemplo com a lentilha que muda no preparo, a instrução completa e um vídeo com trecho. */
function exemplo(): Catalogo {
  const c = baseLista();
  c.produtos[0].pronto = { fator: 2.5, estado: "cozida" };
  const i = c.instrucoes["i-manha"];
  i.ajusteAparelho = "Banco na altura do joelho.";
  i.esperas = [{ passo: 0, segundos: 60 }];
  i.evidenciaFraca = true;
  i.praVoces = "Uma xícara pra cada.";
  i.video = { url: "https://youtu.be/x", mostra: "Chá verde na caneca", conferidoEm: "2026-12-16", conferidoPor: "ela", trecho: { inicioS: 10, fimS: 75 } };
  return c;
}

const fatiaDe = (c: Catalogo, extra: Fatia = {}): Fatia => ({ atributos: c.atributos, itens: c.itens, instrucoes: c.instrucoes, ...extra });

/** O trecho entre o título `titulo` e o próximo título do mesmo nível (ou o fim). */
function secao(md: string, titulo: string): string {
  const inicio = md.indexOf(`${titulo}\n`);
  expect(inicio, titulo).toBeGreaterThanOrEqual(0);
  const nivel = titulo.split(" ")[0];
  const fim = md.indexOf(`\n${nivel} `, inicio + titulo.length);
  return md.slice(inicio, fim < 0 ? undefined : fim);
}

describe("paraMarkdown", () => {
  it("abre com o nome da área", () => {
    expect(paraMarkdown(exemplo(), AREA, fatiaDe(exemplo())).startsWith(`# Revisão: ${AREA}\n`)).toBe(true);
  });

  it("paraMarkdown abre com os rótulos visíveis da área (nome do item, resumo, nível) numa seção 'O que aparece na tela'", () => {
    const c = exemplo();
    const md = paraMarkdown(c, AREA, fatiaDe(c, { produtos: c.produtos, receitas: c.receitas, areas: c.areas, murais: c.murais }));
    expect(md.indexOf("## O que aparece na tela")).toBeLessThan(md.indexOf("## Instruções"));
    const tela = secao(md, "## O que aparece na tela");
    for (const rotulo of ["Chá", "Tomar chá.", "Base", "Partida", "Começo", "Fazer.", "Lentilha", "Sopa", "Cozinha", "pratos · preparo", "Ideias", "Uma ideia"]) {
      expect(tela, rotulo).toContain(rotulo);
    }
    // Só o que a fatia traz: a fatia sem fases não lista a fase do catálogo.
    expect(tela).not.toContain("Etapa um");
  });

  it("o item mostra o rótulo do período (não o id) e o treino mostra a fase, porque o mesmo nome se repete entre fases (Task 26)", () => {
    const c = baseComTreino();
    const tela = secao(paraMarkdown(c, AREA, fatiaDe(c, { treinos: c.treinos })), "## O que aparece na tela");
    expect(tela).toContain("- **Chá** — Tomar chá. _(De manhã cedo; todo dia)_");
    expect(tela).not.toContain("_(cedo;");
    expect(tela).toContain("- **Pernas A** (Etapa um) — segunda, 1 exercícios");
  });

  it("paraMarkdown traz os 8 campos de cada instrução, na ordem", () => {
    const c = exemplo();
    const ins = secao(paraMarkdown(c, AREA, fatiaDe(c)), "### i-manha");
    const ordem = [
      "**Pra que serve:** Acordar.",
      "**Quanto:** 1 xícara",
      "**Ajuste do aparelho:** Banco na altura do joelho.",
      "**Passo a passo:**",
      "1. Prepare o chá. _(espera de 60 s)_",
      "**Pra render mais",
      "**Como saber se está certo:** Está quente.",
      "**Erros comuns:**",
      "- Queimar.",
      "**Como adaptar:**",
      "- Mais fácil: Menos.",
      "- Mais difícil: Mais.",
    ];
    const posicoes = ordem.map((t) => ins.indexOf(t));
    for (const [k, p] of posicoes.entries()) expect(p, ordem[k]).toBeGreaterThanOrEqual(0);
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
  });

  it("instrução sem ajuste do aparelho não mostra o campo; quem usa a instrução aparece", () => {
    const c = base();
    const ins = secao(paraMarkdown(c, AREA, fatiaDe(c)), "### i-manha");
    expect(ins).not.toContain("Ajuste do aparelho");
    expect(ins).toContain("Usada por: item “Chá”");
  });

  it("paraMarkdown marca evidência fraca e mostra praVoces sob o título de opcoes.tituloPraVoces", () => {
    const c = exemplo();
    const md = paraMarkdown(c, AREA, fatiaDe(c), { tituloPraVoces: "Pra quem divide" });
    expect(md).toContain("**Pra render mais** _(evidência fraca)_: Devagar.");
    expect(md).toContain("**Pra quem divide:** Uma xícara pra cada.");
    const forte = base();
    const semMarca = paraMarkdown(forte, AREA, fatiaDe(forte));
    expect(semMarca).toContain("**Pra render mais:** Devagar.");
    expect(semMarca).not.toContain("evidência fraca");
    expect(semMarca).not.toContain("Pra quem divide");
  });

  it("sem opcoes, praVoces sai sob um título genérico", () => {
    const c = exemplo();
    expect(paraMarkdown(c, AREA, fatiaDe(c))).toContain("**Pra vocês:** Uma xícara pra cada.");
  });

  it("paraMarkdown lista vídeo com mostra, trecho e conferidoEm", () => {
    const c = exemplo();
    const ins = secao(paraMarkdown(c, AREA, fatiaDe(c)), "### i-manha");
    expect(ins).toContain("**Vídeo:** https://youtu.be/x — mostra: Chá verde na caneca · trecho 0:10–1:15 · conferido em 2026-12-16");
    const sem = base();
    delete sem.instrucoes["i-manha"].video;
    expect(paraMarkdown(sem, AREA, fatiaDe(sem))).not.toContain("**Vídeo:**");
  });

  it("paraMarkdown com fatia.cardapios tem tabela por dia com gramas na panela e no prato, kcal e proteína do dia; sem cardapios, não tem", () => {
    const c = exemplo();
    const md = paraMarkdown(c, AREA, fatiaDe(c, { cardapios: c.cardapios, receitas: c.receitas, produtos: c.produtos }));
    const cardapio = secao(md, "## Cardápio");
    expect(cardapio).toContain("### Etapa um");
    const segunda = secao(cardapio, "#### Segunda");
    expect(segunda).toContain("| Refeição | Receita | Ingrediente | Na panela (cru) | No prato |");
    expect(segunda).toContain("| Almoço | Sopa (1 porção) | Lentilha | 200 g | 250 g cozida |");
    expect(segunda).toContain("| Almoço | Sopa (1 porção) | Aveia | 40 g | 20 g |");
    expect(segunda).toContain("| Jantar | Sopa (1 porção) | Lentilha | 200 g | 250 g cozida |");
    expect(segunda).toContain("**Total do dia:** 600 kcal · 40 g de proteína");
    // Sexta só com almoço.
    expect(secao(cardapio, "#### Sexta")).toContain("**Total do dia:** 300 kcal · 20 g de proteína");
    // Sábado se divide pelos fins de semana; o rodízio entra na conta pela primeira receita.
    expect(secao(cardapio, "#### Sábado · fim de semana A")).toContain("Nenhuma refeição.");
    const sabadoB = secao(cardapio, "#### Sábado · fim de semana B");
    expect(sabadoB).toContain("| Jantar | Sopa (1 porção; rodízio 1 de 1) | Lentilha | 200 g | 250 g cozida |");
    expect(sabadoB).toContain("**Total do dia:** 300 kcal · 20 g de proteína");
    // Domingo não tem refeição de fim de semana: um dia só.
    expect(cardapio).toContain("#### Domingo\n");
    expect(cardapio).not.toContain("Domingo · fim de semana");

    // Task 26: "na panela" é o cru da panela inteira (o mesmo sentido das telas), não o cru da porção. Com 3 porções de
    // uma receita que rende 2, a panela cresce pra 1,5×.
    const dobro = exemplo();
    dobro.cardapios[0].refeicoes.find((r) => r.momento === "almoco" && r.dias.includes(1))!.porcoes = 3;
    const segundaDobro = secao(secao(paraMarkdown(dobro, AREA, fatiaDe(dobro, { cardapios: dobro.cardapios, receitas: dobro.receitas, produtos: dobro.produtos })), "## Cardápio"), "#### Segunda");
    expect(segundaDobro).toContain("| Almoço | Sopa (3 porções) | Lentilha | 300 g | 750 g cozida |");

    // Sem cardápio na fatia, nenhuma tabela, mesmo com receitas no catálogo.
    const sem = paraMarkdown(c, AREA, fatiaDe(c, { receitas: c.receitas }));
    expect(sem).not.toContain("## Cardápio");
    expect(sem).not.toContain("| Refeição |");
  });
});
