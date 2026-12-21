import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";

// E6, Task 8: a área de cabelo (lavar 4 vezes na semana com finalizador que segura na umidade, máscara de domingo,
// abacaxi pra dormir, os guias do contorno, do cronograma e da meta, e os produtos que repõem).

const F = FATIAS.cabelo;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos)];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const produto = (id: string) => CATALOGO.produtos.find((p) => p.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};

describe("cabelo dela (E6, Task 8)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("lavar 3 a 4 vezes depois do treino; máscara no domingo junto com a lavagem; abacaxi toda noite", () => {
    const lavar = item("cabelo-lavar");
    expect(lavar.periodo).toBe("depois-trabalho");
    expect(lavar.dias.length).toBeGreaterThanOrEqual(3);
    expect(lavar.dias.length).toBeLessThanOrEqual(4);
    expect(lavar.dias).toEqual([0, 1, 3, 5]);
    expect(item("mascara")).toMatchObject({ periodo: "depois-trabalho", dias: [0], atributo: "cabelo" });
    expect(lavar.dias).toContain(0);
    expect(item("cabelo-noite")).toMatchObject({ periodo: "antes-dormir", dias: [0, 1, 2, 3, 4, 5, 6], atributo: "cabelo" });
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toEqual(expect.arrayContaining(["cabelo-lavar", "mascara", "cabelo-noite"]));
  });

  it("guias com título: contorno, cronograma (evidência fraca) e meta", () => {
    const atr = CATALOGO.atributos.find((a) => a.id === "cabelo")!;
    expect(atr.guias).toEqual(["cabelo-meta", "cabelo-corte", "cabelo-cronograma"]);
    for (const g of atr.guias!) expect(ins(g).titulo?.trim(), g).toBeTruthy();
    expect(ins("cabelo-cronograma").evidenciaFraca).toBe(true);
    expect(texto("cabelo-corte")).toMatch(/3 a 4 meses/);
    expect(texto("cabelo-corte")).toMatch(/não acelera/);
    expect(texto("cabelo-meta")).toMatch(/rabo alto/);
    expect(texto("cabelo-meta")).toMatch(/vermelha/);
    expect(CATALOGO.areas.find((a) => a.id === "cabelo")?.secoes).toContain("guias");
  });

  it("todo consumível com duraDias; a touca é compra única; instrução com título e marca só no texto", () => {
    expect(ids(F.produtos)).toEqual(["shampoo", "mascara-cabelo", "finalizador", "touca-cetim", "shampoo-anticaspa"]);
    for (const p of F.produtos) {
      expect(p.atributo, p.id).toBe("cabelo");
      expect(p.instrucao, p.id).toBeDefined();
      expect(ins(p.instrucao!).titulo?.trim(), p.id).toBeTruthy();
      if (p.id === "touca-cetim") expect(p.duraDias).toBeUndefined();
      else expect(p.duraDias, p.id).toBeGreaterThan(0);
    }
    expect(produto("touca-cetim")).toMatchObject({ lugar: "online" });
    expect(produto("touca-cetim").precoRef).toBeGreaterThanOrEqual(15);
    expect(produto("touca-cetim").precoRef).toBeLessThanOrEqual(40);
    expect(produto("finalizador").nome).toBe("Finalizador");
    expect(texto(produto("finalizador").instrucao!)).toMatch(/#todecacho/);
    for (const p of F.produtos) expect(p.nome, p.id).not.toMatch(/Salon Line|todecacho|Novex|Seda|cetoconazol|Cimed/i);
  });

  it("clima quente: o finalizador segura na umidade; lavar sem lavar nos dias de treino de cima", () => {
    expect(texto("cabelo-lavar")).toMatch(/umidade/);
    expect(texto(produto("finalizador").instrucao!)).toMatch(/umidade/);
    expect(texto("cabelo-lavar")).toMatch(/terça e quinta/);
    // as costas entram na rotina: sabonete de rosto 1 min, depois de lavar o corpo
    const lavar = ins("cabelo-lavar");
    const costas = lavar.passos.findIndex((p) => /espuma agir 1 min/.test(p));
    expect(lavar.passos[costas - 1]).toMatch(/costas.*sabonete de rosto/);
    // a espera do anticaspa no couro (2026-12-21) vem antes, no passo do shampoo
    const shampoo = lavar.passos.findIndex((p) => /shampoo anticaspa/.test(p));
    expect(lavar.esperas).toEqual([{ passo: shampoo, segundos: 240 }, { passo: costas, segundos: 60 }]);
  });

  it("caspa tratada de verdade (OBJETIVO §11): cetoconazol 2% na segunda e na sexta, só no couro, 4 semanas e depois manutenção", () => {
    const lavar = texto("cabelo-lavar");
    expect(lavar).toMatch(/segunda e na sexta/);
    expect(lavar).toMatch(/cetoconazol 2%/);
    expect(lavar).toMatch(/4 semanas; depois, só na segunda/);
    expect(lavar).toMatch(/só no couro/);
    // os dias de lavar não mudam: a segunda e a sexta já são dias de lavar
    expect(CATALOGO.itens.find((i) => i.id === "cabelo-lavar")!.dias).toEqual(expect.arrayContaining([1, 5]));
    expect(produto("shampoo-anticaspa")).toMatchObject({ lugar: "farmacia", precoRef: 15, duraDias: 110 });
    expect(texto("p-shampoo-anticaspa")).toMatch(/20 mg\/ml é o mesmo que 2%/);
    expect(CATALOGO.atributos.find((a) => a.id === "cabelo")!.niveis[1].criterios[0].descricao).toMatch(/couro/);
  });

  it("nada de rosa em texto de cabelo (nem cor de produto)", () => {
    for (const id of Object.keys(F.instrucoes)) expect(texto(id), id).not.toMatch(/\brosa\b|lavanda/i);
  });
});
