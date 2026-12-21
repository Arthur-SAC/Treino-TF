import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 12: gingado (postura em pé, caminhada natural, sentar com presença) e dança. Decisão dela (2026-12-18):
// a dança entra já na Fundação só como item opcional, "uma música, dia livre, sem cobrança"; da Construção em diante,
// completa, com o rebolado e o guia de uma música inteira.

const F = FATIAS.gingado;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "gingado", "danca"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const atributo = (id: string) => CATALOGO.atributos.find((a) => a.id === id)!;
const fase = (id: string) => CATALOGO.fases.find((f) => f.id === id)!;
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil, i.praVoces ?? ""].join(" ");
};
const POSICOES_DE_PRESENCA = ["sentar-tornozelos", "sentar-pernas-cruzadas", "sentar-de-lado"];
const DEPOIS = ["construcao", "preparacao", "adaptacao", "forma", "manutencao"];

describe("gingado e dança (E6, Task 12)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("guias do gingado: postura em pé, caminhada, sentar com presença e as 3 posições da Task 11 por referência", () => {
    const g = atributo("gingado").guias!;
    expect(g).toEqual(expect.arrayContaining(["postura-em-pe", "caminhada", "sentar-com-presenca", ...POSICOES_DE_PRESENCA]));
    for (const id of g) expect(ins(id)?.titulo?.trim(), id).toBeTruthy();
    // por referência: a fatia do gingado não traz instrução própria das posições
    for (const id of POSICOES_DE_PRESENCA) expect(Object.keys(F.instrucoes)).not.toContain(id);
    // o guia de sentar com presença cita as 3 pelo título, sem copiar o passo a passo delas
    const presenca = texto("sentar-com-presenca");
    for (const id of POSICOES_DE_PRESENCA) {
      expect(presenca).toContain(ins(id).titulo!);
      for (const passo of ins(id).passos.slice(1)) expect(ins("sentar-com-presenca").passos).not.toContain(passo);
    }
  });

  it("caminhada natural: sem passarela, pés sem cruzar e glúteo médio pela pelve", () => {
    const t = texto("caminhada");
    expect(t).toMatch(/passarela/);
    expect(t).toMatch(/glúteo médio/);
    expect(t).toMatch(/pelve/);
    expect(ins("caminhada").errosComuns.some((e) => /cruzar/i.test(e))).toBe(true);
    expect(t).toMatch(/Passo do seu tamanho, sem esticar a perna pra frente/);
    expect(t).not.toMatch(/passo curto|passo largo/i);
    // o teste do quadril: lateral da cintura, o lado alto é o encurtado, glúteo médio do lado baixo
    expect(ins("postura-em-pe").adaptar.maisDificil).toMatch(/lateral da cintura.*mais alto.*encurtado.*glúteo médio do lado mais baixo/);
  });

  it("gingado-caminhada: depois do trabalho, seg–sex, no passeio dos cães, em toda fase", () => {
    expect(item("gingado-caminhada")).toMatchObject({ periodo: "depois-trabalho", dias: [1, 2, 3, 4, 5], atributo: "gingado" });
    expect(`${item("gingado-caminhada").resumo} ${texto(item("gingado-caminhada").instrucao)}`).toMatch(/cães/);
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("gingado-caminhada");
  });

  it("Fundação: de dança, só o item opcional, sem rebolado; num dia livre (sáb/dom); o opcional segue em todas as fases", () => {
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("danca-livre");
    const f1 = fase("fundacao");
    expect(f1.atributos).not.toContain("danca"); // o atributo (com níveis) só da Construção em diante (OBJETIVO §5)
    const deDanca = f1.itens.filter((id) => CATALOGO.itens.find((i) => i.id === id)?.atributo === "danca");
    expect(deDanca).toEqual(["danca-livre"]);
    expect(item("danca-livre")).toMatchObject({ opcional: true, dias: [0, 6] });
    expect(f1.itens).not.toContain("rebolado");
    expect(texto("danca-livre")).not.toMatch(/rebol/i);
    expect(texto("danca-livre")).toMatch(/sem cobrança/);
    // nenhum critério de nível conta o opcional
    for (const a of CATALOGO.atributos) for (const n of a.niveis) for (const c of n.criterios) expect(JSON.stringify(c)).not.toContain("danca-livre");
  });

  it("da Construção em diante: rebolado completo (ter e qui, rótulo neutro); guia de uma música inteira na dança", () => {
    for (const id of DEPOIS) expect(fase(id).itens, id).toContain("rebolado");
    expect(item("rebolado")).toMatchObject({ nome: "Dança", resumo: "4 movimentos e uma música", dias: [2, 4] });
    expect(item("rebolado").opcional).toBeUndefined();
    expect(item("rebolado").atributo).toBe("danca");
    // Task 26: o h1 do guia bate com o nome que ela vê no Hoje.
    expect(ins("rebolado").titulo).toBe(item("rebolado").nome);
    expect(texto("rebolado")).toMatch(/joelhos dobrados/);
    expect(atributo("danca").guias).toEqual(["uma-musica"]);
    expect(ins("uma-musica").titulo?.trim()).toBeTruthy();
    // o guia aparece desde a Fundação (guia não tem fase): não fala em rebolado
    expect(texto("uma-musica")).not.toMatch(/rebol/i);
  });

  it("a área Movimento da Lista tem os atributos gingado e dança (e a mobilidade, Task 13, e a voz, Task 21) e a seção de guias", () => {
    const m = CATALOGO.areas.find((a) => a.id === "movimento")!;
    expect(m.atributos).toEqual(["mobilidade", "gingado", "danca", "voz"]);
    expect(m.secoes).toEqual(expect.arrayContaining(["rotina", "guias"]));
  });

  it("nada visível expõe; sem dado pessoal no texto", () => {
    const rotulos = [...F.itens.flatMap((i) => [i.nome, i.resumo]), ...Object.values(F.instrucoes).map((i) => i.titulo ?? "")];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });

  // Rodada final (2026-12-21, OBJETIVO §5): a casa não é segura e a academia tem câmera.
  it("dança no quarto, com fone, com cara de alongamento; o horizonte é o pole dance", () => {
    for (const id of ["danca-livre", "uma-musica", "rebolado"]) {
      expect(texto(id), id).toMatch(/quarto/);
      expect(texto(id), id).toMatch(/fone/);
      expect(texto(id), id).toMatch(/alongand|alongamento/);
    }
    expect(texto("rebolado")).toMatch(/pole dance/);
    expect(expoe(texto("rebolado"))).toBe(false);
  });
});
