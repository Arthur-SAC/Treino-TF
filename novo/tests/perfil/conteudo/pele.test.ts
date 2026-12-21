import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { METAS_NIVEL } from "@/perfil/objetivo/metas";

// E6, Task 7: a área de pele (protetor de manhã e de novo à tarde, pele da noite, o gel da noite só no N2, os guias
// das cicatrizes e da pele no calor, e os produtos de farmácia que repõem).

const F = FATIAS.pele;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos)];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const produto = (id: string) => CATALOGO.produtos.find((p) => p.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};
const TODO = [0, 1, 2, 3, 4, 5, 6];

describe("pele dela (E6, Task 7)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("os itens nos períodos e dias: protetor toda manhã, de novo à tarde no dia útil, pele da noite todo dia", () => {
    expect(item("protetor")).toMatchObject({ periodo: "antes-trabalho", dias: TODO, atributo: "pele" });
    expect(item("protetor-tarde")).toMatchObject({ periodo: "no-trabalho", dias: [1, 2, 3, 4, 5], atributo: "pele" });
    expect(item("pele-noite")).toMatchObject({ periodo: "antes-dormir", dias: TODO, atributo: "pele" });
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toEqual(expect.arrayContaining(["protetor", "protetor-tarde", "hidratante-corpo", "pele-noite"]));
    // G22 (controlador, rodada 1): o gel da noite não é item do dia; é guia, e a pele da noite aponta pra ele no N2
    expect(CATALOGO.itens.some((i) => i.id === "adapaleno")).toBe(false);
    expect(ins("pele-noite").adaptar.maisDificil).toMatch(/nível 2.*guia do gel da noite/);
  });

  it("produtos de farmácia, todos consumíveis com duraDias e instrução com título; o gel da noite e o sérum das dobras só no N2", () => {
    expect(ids(F.produtos)).toEqual(["protetor", "protetor-corpo", "sabonete-rosto", "adapaleno", "hidratante-corpo", "desodorante", "niacinamida"]);
    for (const p of F.produtos) {
      expect(p.lugar, p.id).toBe("farmacia");
      expect(p.duraDias, p.id).toBeGreaterThan(0);
      expect(p.instrucao, p.id).toBeDefined();
      expect(ins(p.instrucao!).titulo?.trim(), p.id).toBeTruthy();
    }
    // 2026-12-21: o gel vai também nas marcas das costas, 3 noites por semana (eram 75 dias só com o rosto)
    expect(produto("adapaleno")).toMatchObject({ nivelMin: 2, duraDias: 52 });
    expect(produto("niacinamida")).toMatchObject({ nivelMin: 2 });
    for (const p of F.produtos.filter((x) => !["adapaleno", "niacinamida"].includes(x.id))) expect(p.nivelMin, p.id).toBeUndefined();
  });

  it("o protetor do rosto custa entre R$ 30 e R$ 64 e o gel da noite entre R$ 36 e R$ 54 (objetivo §6)", () => {
    expect(produto("protetor").precoRef).toBeGreaterThanOrEqual(30);
    expect(produto("protetor").precoRef).toBeLessThanOrEqual(64);
    expect(produto("adapaleno").precoRef).toBeGreaterThanOrEqual(36);
    expect(produto("adapaleno").precoRef).toBeLessThanOrEqual(54);
  });

  it("o rótulo não leva marca nem ativo; o texto da instrução leva (o nome pra pedir no balcão)", () => {
    expect(produto("adapaleno").nome).not.toMatch(/adapaleno/i);
    expect(texto(produto("adapaleno").instrucao!)).toMatch(/adapaleno 0,1%/i);
    expect(texto(produto("protetor").instrucao!)).toMatch(/Anasol/);
    expect(texto(produto("protetor-corpo").instrucao!)).toMatch(/Sundown|Vagano/);
    expect(texto(produto("sabonete-rosto").instrucao!)).toMatch(/GL-01/);
  });

  it("o gel da noite: protetor toda manhã é pré-requisito, sobe de 2–3 noites com +1 a cada 4–8 semanas até a meta do N3", () => {
    for (const id of ["pele-gel-noite", produto("adapaleno").instrucao!]) {
      const t = texto(id);
      expect(t, id).toMatch(/protetor/i);
      expect(t, id).toMatch(/toda manhã/i);
      expect(t, id).toMatch(/2 ou 3 noites/);
      expect(t, id).toMatch(/4 a 8 semanas/);
      expect(t, id).toContain(`${METAS_NIVEL.pele.noitesSemana} noites por semana`);
      expect(t, id).toMatch(/receita/i);
    }
  });

  it("clima quente: reaplicação à tarde, toque seco, e costas e axila no guia do calor", () => {
    expect(texto("protetor")).toMatch(/toque seco/i);
    expect(texto("protetor-tarde")).toMatch(/reaplique|de novo/i);
    const atr = CATALOGO.atributos.find((a) => a.id === "pele")!;
    expect(atr.guias).toEqual(["pele-gel-noite", "pele-calor", "pele-uniforme", "foliculite", "pele-cicatrizes"]);
    expect(ins("pele-gel-noite").titulo).toBe("Gel da noite: quando e como começar");
    expect(texto("pele-gel-noite")).not.toMatch(/lâmina/);
    expect(texto("pele-calor")).toMatch(/costas/);
    expect(texto("pele-calor")).toMatch(/axila/);
    // a axila não leva aparador: fica lisa com o creme (misto, decisão dela, 2026-12-21)
    expect(texto("pele-calor")).not.toMatch(/aparador/);
    expect(texto("pele-calor")).toMatch(/creme depilatório/);
    expect(texto("pele-cicatrizes")).toMatch(/microagulhamento/);
    expect(texto("pele-cicatrizes")).toMatch(/laser fracionado/);
  });

  it("pele uniforme no corpo: protetor de corpo de manhã todo dia, hidratante com ureia depois do banho, guia e produto", () => {
    expect(item("protetor")).toMatchObject({ periodo: "antes-trabalho", dias: TODO });
    for (const t of ["braços", "nuca", "colo", "pernas", "protetor de corpo"]) expect(texto("protetor"), t).toMatch(new RegExp(t, "i"));
    expect(item("hidratante-corpo")).toMatchObject({ periodo: "depois-trabalho", dias: TODO, atributo: "pele" });
    const h = texto("hidratante-corpo");
    expect(h).toMatch(/ureia 5 a 10%/);
    expect(h).toMatch(/pele de galinha/);
    expect(h).toMatch(/joelho/);
    expect(item("hidratante-corpo").instrucao).toBe("hidratante-corpo");
    expect(produto("hidratante-corpo")).toMatchObject({ lugar: "farmacia", precoRef: 32, duraDias: 40, instrucao: "p-hidratante-corpo" });
    expect(produto("protetor-corpo").duraDias).toBe(22);
    expect(texto("p-hidratante-corpo")).toMatch(/ureia/);
    const g = texto("pele-uniforme");
    for (const t of ["aparador", "foliculite", "atrito", "resistência à insulina", "meses", "dermatologista"]) expect(g, t).toMatch(new RegExp(t, "i"));
    expect(g).not.toMatch(/trans|hormôni|íntim[ao]s? com/i);
  });

  it("corpo todo uniforme (decisão dela, 2026-12-21): as 6 áreas, o degradê natural sem clarear e nenhum exame", () => {
    const g = texto("pele-uniforme");
    for (const area of ["axila", "virilha", "coxa", "costas", "joelho", "cotovelo"]) expect(ins("pele-uniforme").praQueServe, area).toContain(area);
    expect(g).toMatch(/degradê natural/);
    expect(g).toMatch(/não vai clareador/);
    // "áreas sensíveis" era ambíguo (axila e virilha também se uniformizam): o degradê é só da parte íntima
    expect(ins("pele-uniforme").adaptar.maisDificil).toMatch(/fora da parte íntima \(genitais e entorno\)/);
    expect(g).toMatch(/Na parte íntima \(genitais e entorno\), o degradê natural/);
    expect(g).not.toMatch(/áreas sensíveis/);
    // as seis áreas vêm de uma constante só: a mesma lista no praQueServe e no passo 1
    expect(ins("pele-uniforme").passos[0]).toContain("axila, virilha, parte de dentro da coxa, costas, joelho e cotovelo");
    expect(ins("pele-uniforme").praQueServe).toContain("axila, virilha, parte de dentro da coxa, costas, joelho e cotovelo");
    // hidratante: pula as pernas no domingo das pernas, coerente com o guia do depilador (revisão do lote 4)
    expect(CATALOGO.instrucoes["hidratante-corpo"].passos.join(" ")).toMatch(/domingo das pernas.*pule as pernas: nelas, só amanhã/);
    expect(CATALOGO.instrucoes["depilar-pernas"].passos.join(" ")).toMatch(/nas pernas, só amanhã/);
    // niacinamida: pula a axila na noite do creme, a virilha no sábado do aparador e a coxa no domingo das pernas (lote 4)
    expect(texto("p-niacinamida")).toMatch(/quarta e domingo\), pule a axila; no sábado do aparador, pule a virilha; no domingo das pernas, pule a coxa/);
    // sem exame (decisão dela): antes o guia pedia glicemia e insulina de jejum, e este teste travava a frase
    for (const id of Object.keys(F.instrucoes)) expect(texto(id), id).not.toMatch(/glicemia|insulina de jejum|peça (o )?exame/i);
    // o que faltava: niacinamida nas dobras, desodorante sem álcool, gel nas costas, pintas e SUS primeiro
    expect(g).toMatch(/niacinamida/);
    expect(g).toMatch(/desodorante sem álcool/);
    expect(texto("pele-gel-noite")).toMatch(/costas/);
    expect(texto("pele-cicatrizes")).toMatch(/pintas/);
    expect(ins("pele-cicatrizes").passos[0]).toMatch(/UBS.*SUS/);
    expect(texto("p-niacinamida")).toMatch(/Nunca na parte íntima/);
    expect(texto("p-desodorante")).toMatch(/sem álcool/);
  });

  it("a área Pele mostra os guias", () => {
    expect(CATALOGO.areas.find((a) => a.id === "pele")?.secoes).toContain("guias");
  });
});
