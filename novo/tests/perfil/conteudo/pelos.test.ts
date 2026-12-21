import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL, VERBA_CUIDADO_MES } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 9: a área de pelos (aparador no sábado, pernas a cada 15 dias, os guias da foliculite e do laser, o aparador
// e a lâmina de reposição). Os produtos aparecem na área Pele da Lista, que mostra os dois atributos.
// Correção de 2026-12-21 (misto, decisão dela): aparador só na virilha e na parte íntima, frente e trás; axila e braço
// lisos com creme (item `liso`, produto creme-depilatorio); o N2 deixa de ser "aparador no lugar da lâmina". Antes, o
// teste exigia axila no aparador e "Aparador" como único produto.

const F = FATIAS.pelos;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos)];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const produto = (id: string) => CATALOGO.produtos.find((p) => p.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};

describe("pelos dela (E6, Task 9)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  // Lote 4 (2026-12-21): as pernas saíram do sábado à noite (aparador + pernas passavam do teto de 30 min de app à noite)
  // pro domingo do fim de semana A, à tarde, depois do banho do cabelo.
  it("aparador no sábado antes de dormir; pernas no domingo à tarde de 15 em 15 dias (fim de semana A); os dois em toda fase", () => {
    expect(item("aparador")).toMatchObject({ periodo: "antes-dormir", dias: [6], atributo: "pelos" });
    expect(item("aparador").variante).toBeUndefined();
    expect(item("depilar-pernas")).toMatchObject({ periodo: "depois-trabalho", dias: [0], atributo: "pelos", variante: "A" });
    expect(ins("depilar-pernas").quanto).toMatch(/domingo do fim de semana A, à tarde/);
    expect(ins("depilar-pernas").passos.join(" ")).toMatch(/nas pernas, só amanhã/);
    // o creme fica fora do sábado, que já tem aparador e pernas (revisão do lote 1): quarta e domingo
    expect(item("liso")).toMatchObject({ periodo: "antes-dormir", dias: [3, 0], atributo: "pelos", instrucao: "liso" });
    expect(item("liso").dias).not.toContain(6);
    expect(item("aparador").resumo).not.toMatch(/virilha|íntim/);
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toEqual(expect.arrayContaining(["aparador", "liso", "depilar-pernas"]));
  });

  it("misto até o laser: aparador na virilha e na parte íntima (frente e trás), creme na axila e no braço, lâmina nunca", () => {
    const a = texto("aparador");
    expect(item("aparador").resumo).not.toMatch(/axila/);
    expect(ins("aparador").passos.join(" ")).not.toMatch(/axila/);
    expect(a).toMatch(/[Aa]trás/);
    expect(a).toMatch(/laser/);
    const l = texto("liso");
    for (const t of [/axila/, /braço/, /teste/, /24 h/, /sol forte/, /[Hh]idratante/, /desodorante sem álcool/]) expect(l, String(t)).toMatch(t);
    expect(ins("liso").errosComuns.join(" ")).toMatch(/virilha ou na parte íntima: ali é o aparador/);
    // o cronômetro é de 3 min (ou o tempo da caixa, se for menor) e ardência forte é enxágue na hora
    const p = ins("liso").passos;
    const tempo = p.findIndex((x) => /Espere 3 min, ou o tempo mínimo da caixa se for menor/.test(x));
    expect(ins("liso").esperas).toContainEqual({ passo: tempo, segundos: 180 });
    expect(p.findIndex((x) => /Ardeu forte.*enxágue na hora|Ardeu forte.*na hora.*enxágue/.test(x))).toBeLessThan(tempo);
    // lâmina fora vale pro corpo; no rosto e no pescoço continua até o laser, e o aparador não vai no pescoço
    expect(texto("foliculite")).toMatch(/No corpo, lâmina nunca/);
    expect(texto("foliculite")).toMatch(/No rosto e no pescoço a lâmina continua até o laser/);
    expect(texto("foliculite")).not.toMatch(/aparador sem pente no pescoço/);
    expect(texto("depilar-pernas")).toMatch(/creme/);
    const n2 = CATALOGO.atributos.find((a) => a.id === "pelos")!.niveis[1].criterios[0];
    expect(n2.descricao).toMatch(/[Mm]isto/);
    expect(n2.descricao).not.toBe("Aparador no lugar da lâmina");
  });

  it("nenhum rótulo da área expõe (item, resumo, produto, título de guia e de instrução)", () => {
    const rotulos = [
      ...F.itens.flatMap((i) => [i.nome, i.resumo]),
      ...F.produtos.map((p) => p.nome),
      ...Object.values(F.instrucoes).map((i) => i.titulo ?? ""),
      CATALOGO.atributos.find((a) => a.id === "pelos")!.nome,
    ];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
  });

  it("lâmina nunca na virilha, na axila e na parte íntima: está nos erros comuns do aparador", () => {
    expect(ins("aparador").errosComuns.some((e) => /lâmina/i.test(e))).toBe(true);
    expect(texto("aparador")).toMatch(/virilha/);
    expect(texto("aparador")).toMatch(/parte íntima/);
    // as pernas levam o cuidado com a foliculite na instrução
    expect(texto("depilar-pernas")).toMatch(/esfoli|encrava/i);
    expect(texto("depilar-pernas")).toMatch(/15 dias/);
    // a barba entra na foliculite: a favor do pelo, espuma antes (com espera), aparador no pescoço
    expect(texto("foliculite")).toMatch(/barbeie a favor do pelo/);
    expect(ins("foliculite").esperas).toEqual([{ passo: 2, segundos: 60 }, { passo: 4, segundos: 60 }, { passo: 6, segundos: 300 }]);
    expect(ins("foliculite").adaptar.maisFacil).toMatch(/pescoço/);
  });

  it("guias com título: foliculite, laser no rosto (antes da TH, pedir orçamento) e laser no corpo (pacote de virilha)", () => {
    const atr = CATALOGO.atributos.find((a) => a.id === "pelos")!;
    expect(atr.guias).toEqual(["foliculite", "laser-rosto", "laser-corpo"]);
    for (const g of atr.guias!) expect(ins(g).titulo?.trim(), g).toBeTruthy();
    expect(texto("laser-rosto")).toMatch(/barba/);
    expect(texto("laser-rosto")).toMatch(/antes da TH/);
    expect(texto("laser-rosto")).toMatch(/orçamento/);
    expect(texto("laser-corpo")).toMatch(/R\$ 1\.200 a R\$ 2\.200/);
  });

  it("produtos: o nome é exatamente 'Aparador' (online, compra única); a lâmina de reposição só no texto dele; o creme repõe", () => {
    expect(ids(F.produtos)).toEqual(["aparador", "creme-depilatorio"]);
    expect(produto("creme-depilatorio")).toMatchObject({ nome: "Creme depilatório", lugar: "farmacia", atributo: "pelos", duraDias: 35 });
    expect(produto("creme-depilatorio").nivelMin).toBeUndefined();
    expect(texto("p-creme-depilatorio")).toMatch(/Depi Roll/);
    expect(produto("aparador")).toMatchObject({ nome: "Aparador", lugar: "online", atributo: "pelos" });
    expect(produto("aparador").duraDias).toBeUndefined();
    expect(produto("aparador").nivelMin).toBeUndefined();
    expect(produto("aparador").precoRef).toBeGreaterThanOrEqual(210);
    expect(produto("aparador").precoRef).toBeLessThanOrEqual(290);
    expect(texto(produto("aparador").instrucao!)).toMatch(/QP210 original, kit com 2/);
    for (const p of F.produtos) expect(ins(p.instrucao!).titulo?.trim(), p.id).toBeTruthy();
  });

  it("marca e modelo só no texto da instrução do produto; o texto avisa que o aparador passa da verba do mês", () => {
    for (const p of F.produtos) expect(p.nome, p.id).not.toMatch(/Philips|OneBlade|QP\d|Depi Roll|Veet/i);
    for (const i of F.itens) expect(`${i.nome} ${i.resumo}`, i.id).not.toMatch(/Philips|OneBlade|QP\d/i);
    const t = texto(produto("aparador").instrucao!);
    expect(t).toMatch(/OneBlade Intimate/);
    expect(t).toMatch(/QP2824/);
    expect(t).toContain(`R$ ${VERBA_CUIDADO_MES}`);
    // a ordem das compras (2026-12-21): o aparador entra já na 1ª semana, fora da fila (decisão dela); nunca da Reserva
    expect(t).toMatch(/Não use a Reserva/);
    expect(ins(produto("aparador").instrucao!).quanto).toMatch(/primeira semana/);
    expect(produto("aparador").precoRef).toBeGreaterThan(VERBA_CUIDADO_MES);
  });

  it("os produtos de pelos aparecem numa área da Lista (a Pele mostra pele e pelos)", () => {
    expect(CATALOGO.areas.find((a) => a.id === "pele")?.atributos).toEqual(["pele", "pelos"]);
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
